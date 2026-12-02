package handler

import (
	"net/http"

	"github.com/adrianyebid/fitbeat/music-service/internal/service"
	"github.com/adrianyebid/fitbeat/music-service/internal/musiclibrary"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(r *gin.Engine, engineService *service.EngineService, library *musiclibrary.Library) {
	v1 := r.Group("/api/v1")
	trainingHandler := NewTrainingHandler(engineService)
	wsHandler := NewWSHandler(engineService)
	musicHandler := NewMusicHandler(library)

	v1.GET("/health", HealthCheck)
	v1.GET("/music/tracks", musicHandler.Catalog)
	v1.GET("/music/tracks/:id/audio", musicHandler.Audio)
	v1.POST("/sessions", trainingHandler.CreateSession)
	v1.GET("/sessions/:id", trainingHandler.GetSession)
	v1.POST("/sessions/:id/finish", trainingHandler.FinishSession)
	v1.GET("/ws", wsHandler.HandleSession)
}

func HealthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":  "ok",
		"service": "music-service",
	})
}
