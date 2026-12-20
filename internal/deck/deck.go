package deck

import (
	"embed"
	"encoding/json"
	"io/fs"
	"net/http"
	"strings"
)

//go:embed web/*
var assets embed.FS

// Only expose the game and aggregate activity. Never expose session IDs,
// prompts, hook tokens, or an endpoint that can trigger desktop actions.
func Handler(status func() (int, string, bool)) http.Handler {
	web, _ := fs.Sub(assets, "web")
	files := http.StripPrefix("/deck", http.FileServerFS(web))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Method != "GET" || (r.Header.Get("Sec-Fetch-Site") != "same-origin" && r.Header.Get("Sec-Fetch-Site") != "none" && r.Header.Get("Sec-Fetch-Site") != "") {
			http.Error(w, "Forbidden", 403)
			return
		}
		switch r.URL.Path {
		case "/deck/state":
			if r.Header.Get("X-Deck") != "1" {
				http.Error(w, "Forbidden", 403)
				return
			}
			n, name, enabled := status()
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]any{"count": n, "agent": name, "enabled": enabled})
		default:
			name, ok := strings.CutPrefix(r.URL.Path, "/deck/")
			if !ok || (name != "" && (!fs.ValidPath(name) || strings.Contains(name, "/") || name == ".")) {
				http.NotFound(w, r)
				return
			}
			files.ServeHTTP(w, r)
		}
	})
}
