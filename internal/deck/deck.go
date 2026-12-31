package deck

import (
	"agentfocus/internal/core"
	"agentfocus/internal/locale"
	"embed"
	"encoding/json"
	"io/fs"
	"net/http"
	"strings"
)

//go:embed web/*
var assets embed.FS

func Mascot() []byte { data, _ := assets.ReadFile("web/beat.png"); return data }

// Only expose the game and aggregate activity. Never expose session IDs,
// prompts, hook tokens, or an endpoint that can trigger desktop actions.
func Handler(status func() (int, string, bool)) http.Handler {
	return Live(func() core.Activity {
		n, name, enabled := status()
		return core.Activity{Count: n, Agent: name, Enabled: enabled}
	})
}
func Live(status func() core.Activity) http.Handler {
	web, _ := fs.Sub(assets, "web")
	files := http.StripPrefix("/deck", http.FileServerFS(web))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Method == "PUT" && r.URL.Path == "/deck/language" {
			if r.Header.Get("Origin") != "http://"+r.Host || r.Header.Get("Sec-Fetch-Site") != "same-origin" || r.Header.Get("X-Deck") != "1" {
				http.Error(w, "Forbidden", 403)
				return
			}
			code := r.Header.Get("X-Language")
			if !locale.Valid(code) {
				http.Error(w, "Unsupported language", 400)
				return
			}
			if err := locale.Set(code); err != nil {
				http.Error(w, "Cannot save language", 500)
				return
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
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
			snapshot := status()
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(struct {
				core.Activity
				Language string `json:"language"`
			}{snapshot, locale.Code()})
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
