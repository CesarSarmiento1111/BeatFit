package handler

import (
	"errors"
	"net/http"

	"github.com/adrianyebid/fitbeat/music-service/internal/musiclibrary"
	"github.com/gin-gonic/gin"
)

type MusicHandler struct {
	library *musiclibrary.Library
}

func NewMusicHandler(library *musiclibrary.Library) *MusicHandler {
	return &MusicHandler{library: library}
}

func (h *MusicHandler) Catalog(c *gin.Context) {
	tracks, err := h.library.Catalog()
	if err != nil {
		if errors.Is(err, musiclibrary.ErrUnavailable) {
			c.JSON(http.StatusServiceUnavailable, gin.H{
				"message": "La biblioteca de música del servidor no está disponible.",
				"details": []string{"Comprueba que FITBEAT_MUSIC_DIR exista y que el servicio tenga permiso de lectura."},
			})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"message": "No se pudo leer el catálogo musical.", "details": []string{}})
		return
	}
	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, gin.H{"tracks": tracks})
}

func (h *MusicHandler) Audio(c *gin.Context) {
	path, contentType, ok := h.library.Resolve(c.Param("id"))
	if !ok {
		c.JSON(http.StatusNotFound, gin.H{"message": "La canción ya no está disponible en el catálogo.", "details": []string{}})
		return
	}
	if contentType != "" {
		c.Header("Content-Type", contentType)
	}
	c.Header("Cache-Control", "private, max-age=60")
	http.ServeFile(c.Writer, c.Request, path)
}
