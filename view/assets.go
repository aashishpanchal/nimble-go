package view

import "embed"

// Wails uses Go's `embed` package to embed the frontend files into the binary.
// Any files in the view/dist folder will be embedded into the binary and
// made available to the frontend.
// See https://pkg.go.dev/embed for more information.

//go:embed all:dist
var Assets embed.FS
