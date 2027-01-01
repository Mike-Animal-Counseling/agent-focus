// Package winpath validates application-owned paths before privileged file operations.
package winpath

import (
	"errors"
	"golang.org/x/sys/windows"
	"path/filepath"
)

// Plain rejects junctions and symbolic links, including intermediate components.
// A missing leaf is allowed for exclusive creation.
func Plain(path string) bool {
	if !filepath.IsAbs(path) {
		return false
	}
	for p := filepath.Clean(path); ; p = filepath.Dir(p) {
		ptr, err := windows.UTF16PtrFromString(p)
		if err != nil {
			return false
		}
		attr, err := windows.GetFileAttributes(ptr)
		if err == nil {
			if attr&windows.FILE_ATTRIBUTE_REPARSE_POINT != 0 {
				return false
			}
		} else if !errors.Is(err, windows.ERROR_FILE_NOT_FOUND) && !errors.Is(err, windows.ERROR_PATH_NOT_FOUND) {
			return false
		}
		if filepath.Dir(p) == p {
			return true
		}
	}
}
