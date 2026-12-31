// Package scripts ships the existing Windows approval adapter with the installer.
package scripts

import _ "embed"

//go:embed hook_probe.ps1
var Codex []byte
