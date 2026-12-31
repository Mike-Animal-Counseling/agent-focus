// Package updater builds bounded copy/literal deltas. A reconstructed file
// must pass the same publisher and digest checks as a full download.
package updater

import (
	"bytes"
	"crypto/sha256"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"strconv"
	"strings"
)

const limit = 64 << 20
const block = 4096

var invalid = errors.New("invalid update")

func Make(old, next []byte) ([]byte, error) {
	if len(old) > limit || len(next) > limit || len(next) == 0 {
		return nil, invalid
	}
	index := map[[32]byte]int{}
	for i := 0; i+block <= len(old); i += block {
		index[sha256.Sum256(old[i:i+block])] = i
	}
	var dst bytes.Buffer
	dst.WriteString("AFD1")
	h := sha256.Sum256(old)
	dst.Write(h[:])
	for len(next) > 0 {
		n := min(block, len(next))
		chunk := next[:n]
		next = next[n:]
		if pos, ok := index[sha256.Sum256(chunk)]; ok && n == block {
			binary.Write(&dst, binary.LittleEndian, int32(pos))
		} else {
			binary.Write(&dst, binary.LittleEndian, -int32(n))
			dst.Write(chunk)
		}
	}
	return dst.Bytes(), nil
}
func Apply(old, patch []byte) ([]byte, error) {
	h := sha256.Sum256(old)
	if len(patch) <= 36 || len(patch) > limit || string(patch[:4]) != "AFD1" || !bytes.Equal(patch[4:36], h[:]) {
		return nil, invalid
	}
	r := bytes.NewReader(patch[36:])
	var out bytes.Buffer
	for r.Len() > 0 {
		var pos int32
		if binary.Read(r, binary.LittleEndian, &pos) != nil || pos < -block {
			return nil, invalid
		}
		if pos < 0 {
			if -int(pos) > r.Len() || out.Len()-int(pos) > limit {
				return nil, invalid
			}
			if _, e := io.CopyN(&out, r, -int64(pos)); e != nil {
				return nil, e
			}
		} else {
			p := int(pos)
			if p > len(old)-block || out.Len()+block > limit {
				return nil, invalid
			}
			out.Write(old[p : p+block])
		}
	}
	return out.Bytes(), nil
}
func version(s string) ([3]int, error) {
	var v [3]int
	parts := strings.Split(strings.TrimPrefix(s, "v"), ".")
	if len(parts) != 3 {
		return v, invalid
	}
	for i, p := range parts {
		num, e := strconv.Atoi(p)
		if e != nil || num < 0 || num > 999999 || fmt.Sprint(num) != p {
			return v, invalid
		}
		v[i] = num
	}
	return v, nil
}
func newer(a, b string) bool {
	x, e := version(a)
	y, f := version(b)
	if e != nil || f != nil {
		return false
	}
	for i := range x {
		if x[i] != y[i] {
			return x[i] > y[i]
		}
	}
	return false
}
