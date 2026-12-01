package main

import (
	"log"
	"nimble/src"
	"nimble/view"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func main() {
	app := application.New(application.Options{
		Name:        "nimble",
		Description: "Lightweight Todo & Markdown Notes App",
		Services: []application.Service{
			application.NewService(src.NewTodoService()),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(view.Assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:         "Nimble",
		Width:         760,
		Height:        620,
		DisableResize: true,
		Mac: application.MacWindow{
			TitleBar: application.MacTitleBarHidden,
		},
		BackgroundColour: application.NewRGB(22, 21, 20),
		URL:              "/",
	})

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
