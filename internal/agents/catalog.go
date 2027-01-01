// Package agents defines the supported event namespaces and UI capabilities.
package agents

import (
	_ "embed"
	"encoding/json"
)

type Profile struct {
	ID   string   `json:"id"`
	Name string   `json:"name"`
	Mode string   `json:"mode"`
	Bin  string   `json:"bin"`
	Dir  string   `json:"dir"`
	ACP  []string `json:"acp"`
}

//go:embed catalog.json
var Catalog json.RawMessage
var All []Profile
var names = map[string]string{}

func init() {
	if err := json.Unmarshal(Catalog, &All); err != nil {
		panic(err)
	}
	for _, p := range All {
		if p.ID == "" || p.Name == "" || names[p.ID] != "" {
			panic("invalid profile")
		}
		names[p.ID] = p.Name
	}
	names["generic"] = "Agent"
}
func Name(id string) string {
	if id == "" {
		return "Codex"
	}
	return names[id]
}
func ID(name string) string {
	for k, v := range names {
		if v == name {
			return k
		}
	}
	return ""
}

func HasACP(id string) bool {
	for _, p := range All {
		if p.ID == id {
			return len(p.ACP) > 0
		}
	}
	return false
}
