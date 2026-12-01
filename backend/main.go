// A Creative Odyssey — web server.
//
// Serves the static front end, accounts (cookie sessions), lesson data for
// logged-in users, and per-user progress.
//
//	cd backend && go run .
package main

import (
	"log"
	"net/http"
	"time"

	"creativeodyssey/config"
	"creativeodyssey/db"
	"creativeodyssey/server"
)

func main() {
	cfg := config.Load()

	database, err := db.Connect(cfg.DatabasePath)
	if err != nil {
		log.Fatalf("database: %v", err)
	}

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           server.New(database, cfg).Router(),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       120 * time.Second,
	}
	log.Printf("A Creative Odyssey listening on http://localhost:%s", cfg.Port)
	log.Fatal(srv.ListenAndServe())
}
