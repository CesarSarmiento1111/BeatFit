package musiclibrary

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"mime"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
)

var ErrUnavailable = errors.New("music library is unavailable")

var supportedExtensions = map[string]string{
	".mp3":  "audio/mpeg",
	".wav":  "audio/wav",
	".ogg":  "audio/ogg",
	".oga":  "audio/ogg",
	".m4a":  "audio/mp4",
	".aac":  "audio/aac",
	".flac": "audio/flac",
	".webm": "audio/webm",
}

var tempoPattern = regexp.MustCompile(`(?i)(^|[^0-9])([5-9][0-9]|1[0-9]{2}|2[01][0-9])\s*(bpm)?([^0-9]|$)`)
var trailingTempoPattern = regexp.MustCompile(`(?i)(?:^|\s)([5-9][0-9]|1[0-9]{2}|2[01][0-9])\s*(?:bpm)?$`)
var folderRangePattern = regexp.MustCompile(`^\s*(\d{2,3})\s*-\s*(\d{2,3})\s*$`)

type Track struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	Artist     string `json:"artist,omitempty"`
	BPM        *int   `json:"bpm,omitempty"`
	MusicRange string `json:"music_range,omitempty"`
	AudioURL   string `json:"audio_url"`
}

type Library struct {
	root string
	mu   sync.RWMutex
	byID map[string]string
}

func New(root string) *Library {
	return &Library{root: filepath.Clean(root), byID: make(map[string]string)}
}

func (l *Library) Catalog() ([]Track, error) {
	rootInfo, err := os.Stat(l.root)
	if err != nil || !rootInfo.IsDir() {
		return nil, fmt.Errorf("%w: %s", ErrUnavailable, l.root)
	}

	tracks := make([]Track, 0)
	byID := make(map[string]string)
	err = filepath.WalkDir(l.root, func(path string, entry os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			return nil
		}
		if entry.Type()&os.ModeSymlink != 0 {
			return nil
		}

		ext := strings.ToLower(filepath.Ext(entry.Name()))
		_, supported := supportedExtensions[ext]
		if !supported {
			return nil
		}
		info, infoErr := entry.Info()
		if infoErr != nil || !info.Mode().IsRegular() {
			return nil
		}

		relative, relErr := filepath.Rel(l.root, path)
		if relErr != nil {
			return relErr
		}
		id := fmt.Sprintf("%x", sha256.Sum256([]byte(filepath.ToSlash(relative))))
		name, artist := displayMetadata(strings.TrimSuffix(entry.Name(), filepath.Ext(entry.Name())))
		track := Track{ID: id, Name: name, Artist: artist, MusicRange: musicRangeFromPath(l.root, path), AudioURL: "/api/v1/music/tracks/" + id + "/audio"}
		if match := tempoPattern.FindStringSubmatch(entry.Name()); len(match) == 5 {
			var bpm int
			_, _ = fmt.Sscanf(match[2], "%d", &bpm)
			track.BPM = &bpm
		}
		tracks = append(tracks, track)
		byID[id] = path
		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("%w: unable to scan configured folder", ErrUnavailable)
	}

	sort.Slice(tracks, func(i, j int) bool {
		return strings.ToLower(tracks[i].Name) < strings.ToLower(tracks[j].Name)
	})
	l.mu.Lock()
	l.byID = byID
	l.mu.Unlock()
	return tracks, nil
}

func musicRangeFromPath(root, path string) string {
	relative, err := filepath.Rel(root, path)
	if err != nil {
		return ""
	}
	parts := strings.Split(relative, string(filepath.Separator))
	for index := 0; index+1 < len(parts); index++ {
		if !strings.EqualFold(parts[index], "BPM") {
			continue
		}
		match := folderRangePattern.FindStringSubmatch(parts[index+1])
		if len(match) != 3 {
			return ""
		}
		var minimum, maximum int
		if _, err := fmt.Sscanf(match[1], "%d", &minimum); err != nil {
			return ""
		}
		if _, err := fmt.Sscanf(match[2], "%d", &maximum); err != nil || minimum > maximum {
			return ""
		}
		return fmt.Sprintf("%d - %d", minimum, maximum)
	}
	return ""
}

func (l *Library) Resolve(id string) (string, string, bool) {
	if len(id) != sha256.Size*2 {
		return "", "", false
	}
	if _, err := hex.DecodeString(id); err != nil {
		return "", "", false
	}
	l.mu.RLock()
	path, ok := l.byID[id]
	l.mu.RUnlock()
	if !ok {
		return "", "", false
	}
	info, err := os.Stat(path)
	if err != nil || !info.Mode().IsRegular() {
		return "", "", false
	}
	root, err := filepath.EvalSymlinks(l.root)
	if err != nil {
		return "", "", false
	}
	resolved, err := filepath.EvalSymlinks(path)
	if err != nil {
		return "", "", false
	}
	relative, err := filepath.Rel(root, resolved)
	if err != nil || relative == ".." || strings.HasPrefix(relative, ".."+string(filepath.Separator)) || filepath.IsAbs(relative) {
		return "", "", false
	}
	contentType := supportedExtensions[strings.ToLower(filepath.Ext(resolved))]
	if contentType == "" {
		contentType = mime.TypeByExtension(filepath.Ext(resolved))
	}
	return resolved, contentType, true
}

func displayMetadata(base string) (string, string) {
	parts := strings.SplitN(base, " - ", 2)
	if len(parts) == 2 && strings.TrimSpace(parts[0]) != "" && strings.TrimSpace(parts[1]) != "" {
		return stripTrailingTempo(strings.TrimSpace(parts[1])), strings.TrimSpace(parts[0])
	}
	return stripTrailingTempo(base), ""
}

func stripTrailingTempo(title string) string {
	loc := trailingTempoPattern.FindStringIndex(title)
	if loc == nil {
		return title
	}
	return strings.TrimSpace(title[:loc[0]])
}
