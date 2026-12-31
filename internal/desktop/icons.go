package desktop

import (
	"embed"
	"encoding/base64"
	"path"
	"strings"
)

//go:embed logos/*.png logos/*.svg
var artwork embed.FS

// Render only as isolated images, never as markup in the privileged panel.
func brandIcons() map[string]string {
	files, _ := artwork.ReadDir("logos")
	icons := make(map[string]string, len(files))
	for _, f := range files {
		name := f.Name()
		ext := path.Ext(name)
		mime := "image/png"
		if ext == ".svg" {
			mime = "image/svg+xml"
		}
		data, err := artwork.ReadFile("logos/" + name)
		if err == nil {
			icons[strings.TrimSuffix(name, ext)] = "data:" + mime + ";base64," + base64.StdEncoding.EncodeToString(data)
		}
	}
	return icons
}
