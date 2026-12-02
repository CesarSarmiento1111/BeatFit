package musiclibrary

import (
	"os"
	"path/filepath"
	"testing"
)

func TestCatalogUsesOnlySupportedFilesAndExtractsMetadata(t *testing.T) {
	root := t.TempDir()
	for name, content := range map[string]string{
		"Artist Name - Tempo Run 145bpm.mp3": "audio",
		"Quiet.wav":                          "audio",
		"notes.txt":                          "not audio",
	} {
		if err := os.WriteFile(filepath.Join(root, name), []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
	}

	tracks, err := New(root).Catalog()
	if err != nil {
		t.Fatalf("Catalog() error = %v", err)
	}
	if len(tracks) != 2 {
		t.Fatalf("Catalog() returned %d tracks, want 2", len(tracks))
	}
	var tempoTrack Track
	for _, track := range tracks {
		if track.BPM != nil {
			tempoTrack = track
		}
	}
	if tempoTrack.Name != "Tempo Run" || tempoTrack.Artist != "Artist Name" || tempoTrack.BPM == nil || *tempoTrack.BPM != 145 {
		t.Fatalf("unexpected extracted metadata: %+v", tempoTrack)
	}
	if _, _, ok := New(root).Resolve(tempoTrack.ID); ok {
		t.Fatal("Resolve() unexpectedly accepted an ID from a different catalog instance")
	}

	library := New(root)
	if _, err := library.Catalog(); err != nil {
		t.Fatal(err)
	}
	if _, _, ok := library.Resolve(tempoTrack.ID); !ok {
		t.Fatal("Resolve() rejected a track listed in the catalog")
	}
	if _, _, ok := library.Resolve("../../etc/passwd"); ok {
		t.Fatal("Resolve() accepted a path instead of a catalog ID")
	}
}

func TestCatalogSeparatesTrailingTempoFromDisplayedTitle(t *testing.T) {
	root := t.TempDir()
	files := []string{
		"BPM/85 - 105/Coldplay - Yellow 90.mp3",
		"BPM/110 - 125/Artist - Running Song 120.mp3",
		"BPM/126 - 138/Artist - Song Name 140.wav",
		"BPM/138 - 155/Artist - Summer of 1984.mp3",
		"BPM/155 - 175/Artist - Song 90 in the title.mp3",
	}
	wantRange := map[string]string{
		"Yellow": "85 - 105", "Running Song": "110 - 125", "Song Name": "126 - 138",
		"Summer of 1984": "138 - 155", "Song 90 in the title": "155 - 175",
	}
	for _, name := range files {
		path := filepath.Join(root, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte("audio"), 0o600); err != nil {
			t.Fatal(err)
		}
	}

	tracks, err := New(root).Catalog()
	if err != nil {
		t.Fatalf("Catalog() error = %v", err)
	}
	want := map[string]struct {
		artist string
		bpm    int
	}{
		"Yellow":               {artist: "Coldplay", bpm: 90},
		"Running Song":         {artist: "Artist", bpm: 120},
		"Song Name":            {artist: "Artist", bpm: 140},
		"Summer of 1984":       {artist: "Artist", bpm: 0},
		"Song 90 in the title": {artist: "Artist", bpm: 90},
	}
	for _, track := range tracks {
		expectation, ok := want[track.Name]
		if !ok || track.Artist != expectation.artist {
			t.Errorf("unexpected visible metadata: %+v", track)
			continue
		}
		if track.MusicRange != wantRange[track.Name] {
			t.Errorf("%q music range = %q, want %q", track.Name, track.MusicRange, wantRange[track.Name])
		}
		delete(want, track.Name)
		if expectation.bpm == 0 {
			if track.BPM != nil {
				t.Errorf("%q should not have detected BPM, got %d", track.Name, *track.BPM)
			}
			continue
		}
		if track.BPM == nil || *track.BPM != expectation.bpm {
			t.Errorf("%q BPM = %v, want %d", track.Name, track.BPM, expectation.bpm)
		}
	}
	if len(want) != 0 {
		t.Errorf("catalog omitted expected displayed titles: %v", want)
	}
}

func TestCatalogHandlesMissingAndEmptyFolders(t *testing.T) {
	missing := filepath.Join(t.TempDir(), "not-created")
	if _, err := New(missing).Catalog(); err == nil {
		t.Fatal("Catalog() should report a missing library")
	}

	empty := t.TempDir()
	tracks, err := New(empty).Catalog()
	if err != nil {
		t.Fatalf("Catalog() on empty library error = %v", err)
	}
	if len(tracks) != 0 {
		t.Fatalf("Catalog() on empty library returned %d tracks", len(tracks))
	}
}

func TestCatalogRefreshFindsNewFiles(t *testing.T) {
	root := t.TempDir()
	library := New(root)
	tracks, err := library.Catalog()
	if err != nil || len(tracks) != 0 {
		t.Fatalf("initial Catalog() = %d tracks, %v; want empty catalog", len(tracks), err)
	}
	if err := os.WriteFile(filepath.Join(root, "New Song 100bpm.wav"), []byte("audio"), 0o600); err != nil {
		t.Fatal(err)
	}
	tracks, err = library.Catalog()
	if err != nil || len(tracks) != 1 {
		t.Fatalf("refreshed Catalog() = %d tracks, %v; want one new track", len(tracks), err)
	}
}
