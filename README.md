<p align="center">
  <img src="docs/nimble-with-text.svg" alt="Nimble" width="250" />
</p>

# Nimble

Lightweight desktop Todo & Markdown Notes app built with **Wails v3**, **Go**, and **React 19**.

## Features

- Single-task `.md` file attachment and inline Markdown notes
- GFM Markdown preview (`@uiw/react-markdown-preview`) and editor toggle with Cancel / Apply
- Tag management (`Create`, `Rename`, `Delete`) and per-task tag picker
- Virtualized task list powered by `@tanstack/react-virtual`
- Hash routing via `wouter` (`#/` and `#/tasks/:id`)
- Local JSON persistence under the OS user config directory (`nimble/todos.json`)
- React 19 (`use`, `Suspense`, `useOptimistic`, `useTransition`, `useActionState`, `useFormStatus`) + React Compiler

## Prerequisites

- [Go](https://go.dev/) 1.26+
- [Bun](https://bun.sh/)
- [Wails v3 CLI](https://v3.wails.io/) (`wails3`)
- [just](https://just.systems/)

## Commands

```sh
just --list        # Show all available recipes
just dev           # Run in dev mode with hot reload
just build         # Build production binary (bin/nimble)
just package       # Package macOS .app bundle (bin/nimble.app)
just run           # Run built binary / app bundle
just lint          # Run Go linter/vet and frontend oxlint
just web-check     # Run TypeScript check, oxfmt check, and oxlint
just web-format    # Format frontend code with oxfmt
just bindings      # Regenerate Wails TypeScript bindings
```

## Testing

```sh
go test ./...
```
