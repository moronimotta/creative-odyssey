// A Creative Odyssey — web server.
//
// Serves the static front end, accounts (cookie sessions), lesson data for
// logged-in users, and per-user progress.
//
//	cd backend && go run .
//	cd backend && go run . admin grant you@example.com   (see admin_cmd.go)
package main

import (
	"log"
	"net"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"

	"creativeodyssey/config"
	"creativeodyssey/db"
	"creativeodyssey/server"
)

func main() {
	cfg := config.Load()
	if cfg.OnVercel && os.Getenv("GIN_MODE") == "" {
		gin.SetMode(gin.ReleaseMode)
	}

	database, err := db.Connect(cfg.Database)
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	if db.IsPostgres(cfg.Database) {
		log.Println("Database: Postgres (DATABASE_URL)")
	} else {
		log.Printf("Database: SQLite file %s", cfg.Database)
	}
	if len(os.Args) > 1 {
		os.Exit(runCommand(database, os.Args[1:]))
	}

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           server.New(database, cfg).Router(),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       120 * time.Second,
	}
	ln, err := net.Listen("tcp", srv.Addr)
	if err != nil {
		log.Fatalf("can't listen on port %s (is another copy already running?): %v", cfg.Port, err)
	}
	log.Printf("A Creative Odyssey listening on http://localhost:%s", cfg.Port)
	log.Fatal(srv.Serve(ln))
}
