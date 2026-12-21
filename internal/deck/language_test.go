package deck

import (
	"agentfocus/internal/locale"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestLanguageSetting(t *testing.T) {
	root := t.TempDir()
	path := filepath.Join(root, "config.json")
	locale.Load(path)
	handler := Handler(func() (int, string, bool) { return 0, "", true })
	const origin = "http://127.0.0.1:27182"
	for _, tc := range []struct {
		code, origin, site, header string
		want                       int
	}{
		{"en", "http://other.invalid", "same-origin", "1", 403},
		{"ja", origin, "cross-site", "1", 403},
		{"ja", origin, "same-origin", "", 403},
		{"../invalid", origin, "same-origin", "1", 400},
		{"zh-TW", origin, "same-origin", "1", 204},
		{"ja", origin, "same-origin", "1", 204},
		{"en", origin, "same-origin", "1", 204},
		{"zh-CN", origin, "same-origin", "1", 204},
	} {
		req := httptest.NewRequest("PUT", origin+"/deck/language", nil)
		req.Header.Set("Origin", tc.origin)
		req.Header.Set("Sec-Fetch-Site", tc.site)
		req.Header.Set("X-Deck", tc.header)
		req.Header.Set("X-Language", tc.code)
		out := httptest.NewRecorder()
		handler.ServeHTTP(out, req)
		if out.Code != tc.want {
			t.Fatalf("%s got %d want %d", tc.code, out.Code, tc.want)
		}
		if tc.want == 204 {
			data, err := os.ReadFile(filepath.Join(root, "language.txt"))
			if err != nil || string(data) != tc.code || locale.Code() != tc.code {
				t.Fatal("preference not persisted")
			}
		}
	}
}
