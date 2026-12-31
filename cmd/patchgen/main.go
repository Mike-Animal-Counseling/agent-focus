package main

import (
	"agentfocus/internal/updater"
	"bytes"
	"log"
	"os"
)

func main() {
	if len(os.Args) != 4 {
		log.Fatal("patchgen old.exe new.exe output.afd")
	}
	a, e := os.ReadFile(os.Args[1])
	if e != nil {
		log.Fatal(e)
	}
	b, e := os.ReadFile(os.Args[2])
	if e != nil {
		log.Fatal(e)
	}
	p, e := updater.Make(a, b)
	if e != nil {
		log.Fatal(e)
	}
	got, e := updater.Apply(a, p)
	if e != nil || !bytes.Equal(got, b) {
		log.Fatal("delta verification failed")
	}
	if e = os.WriteFile(os.Args[3], p, 0600); e != nil {
		log.Fatal(e)
	}
}
