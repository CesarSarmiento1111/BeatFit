package main

import (
	"log"
	"os"
	"strings"
	"time"

	"github.com/adrianyebid/fitbeat/music-service/config"
	"github.com/adrianyebid/fitbeat/music-service/internal/events"
	"github.com/adrianyebid/fitbeat/music-service/internal/handler"
	"github.com/adrianyebid/fitbeat/music-service/internal/musiclibrary"
	"github.com/adrianyebid/fitbeat/music-service/internal/repository"
	"github.com/adrianyebid/fitbeat/music-service/internal/service"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()

	frontendOrigins := make([]string, 0)
	for _, origin := range strings.Split(os.Getenv("FRONTEND_ORIGINS"), ",") {
		if origin = strings.TrimSpace(origin); origin != "" {
			frontendOrigins = append(frontendOrigins, origin)
		}
	}
	if len(frontendOrigins) == 0 {
		frontendOrigins = []string{"http://localhost:5173"}
	}

	r := gin.Default()
	r.Use(cors.New(cors.Config{
		AllowOrigins: frontendOrigins,
		AllowMethods: []string{"GET", "POST", "PUT", "OPTIONS"},
		AllowHeaders: []string{"Authorization", "Content-Type"},
		MaxAge:       12 * time.Hour,
	}))
	engineRepository, err := repository.NewCouchDBRepository(cfg.CouchDBAddr)
	if err != nil {
		log.Fatalf("Failed to connect to CouchDB: %v", err)
	}

	var publisher events.Publisher = events.NewNoopPublisher()
	if cfg.Events.Enabled {
		rabbitPublisher, err := connectRabbitWithRetry(
			cfg.Events.RabbitURL,
			cfg.Events.ExchangeName,
			cfg.Events.Source,
		)
		if err != nil {
			log.Fatalf("Failed to connect to RabbitMQ: %v", err)
		}
		publisher = rabbitPublisher
	}
	defer publisher.Close()

	engineService := service.NewEngineService(engineRepository, publisher, cfg.Events.Source)

	if cfg.MusicDir == "" {
		log.Fatal("Unable to determine the music library folder; set FITBEAT_MUSIC_DIR")
	}
	musicLibrary := musiclibrary.New(cfg.MusicDir)
	handler.RegisterRoutes(r, engineService, musicLibrary)

	log.Printf("Music Service running on port %s", cfg.Port)
	if err := r.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

func connectRabbitWithRetry(rabbitURL, exchangeName, source string) (*events.RabbitPublisher, error) {
	var lastErr error
	for attempt := 1; attempt <= 20; attempt++ {
		publisher, err := events.NewRabbitPublisher(rabbitURL, exchangeName, source)
		if err == nil {
			return publisher, nil
		}

		lastErr = err
		log.Printf("RabbitMQ connection attempt %d/20 failed: %v", attempt, err)
		time.Sleep(2 * time.Second)
	}

	return nil, lastErr
}
