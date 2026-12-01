# Nimble Justfile
# https://just.systems

set shell := ["bash", "-c"]
set quiet

BIN_DIR := "bin"
APP_NAME := "nimble"
VITE_PORT := env("WAILS_VITE_PORT", "9245")
MAIN_PATH := "./cmd"

# macOS deployment target to eliminate ld version mismatch warnings
MACOS_VER := `xcrun --show-sdk-version 2>/dev/null || echo "12.0"`
export MACOSX_DEPLOYMENT_TARGET := MACOS_VER
export CGO_CFLAGS := "-mmacosx-version-min=" + MACOS_VER
export CGO_LDFLAGS := "-mmacosx-version-min=" + MACOS_VER

[private]
@default:
    @just --list --unsorted

# --------------------------
# General / Project Commands
# --------------------------

# Setup development environment, dependencies, and git hooks
[group("General")]
@setup: _require-lefthook _require-bun
    @just tidy
    @just web-deps
    @lefthook install
    @printf "Setup complete.\n"

# Revert setup artifacts and caches
[group("General")]
@teardown:
    @go clean -modcache -cache -testcache
    @rm -rf {{ BIN_DIR }} view/node_modules view/dist .task

# Build the desktop application for production
[group("General")]
@build: tidy icons web-deps bindings web-build
    @printf "Building {{ APP_NAME }} native binary...\n"
    @mkdir -p {{ BIN_DIR }}
    @wails3 tool prepare-macos-output \
        --dir "{{ BIN_DIR }}"
    @go build \
        -tags production \
        -trimpath \
        -buildvcs=false \
        -ldflags="-w -s" \
        -o "{{ BIN_DIR }}/{{ APP_NAME }}" \
        {{ MAIN_PATH }}
    @printf "Built {{ BIN_DIR }}/{{ APP_NAME }}\n"

# Build dev binary (used by wails3 dev mode)
[group("General")]
@build-dev: tidy bindings web-deps
    @printf "Building {{ APP_NAME }} (dev mode)...\n"
    @mkdir -p {{ BIN_DIR }}
    @wails3 tool prepare-macos-output \
        --dir "{{ BIN_DIR }}"
    @go build \
        -buildvcs=false \
        -gcflags=all="-l" \
        -o "{{ BIN_DIR }}/{{ APP_NAME }}" \
        {{ MAIN_PATH }}

# Run the compiled desktop application
[group("General")]
@run:
    @if [ -x "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/MacOS/{{ APP_NAME }}" ]; then \
        "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/MacOS/{{ APP_NAME }}"; \
    elif [ -x "{{ BIN_DIR }}/{{ APP_NAME }}" ]; then \
        "{{ BIN_DIR }}/{{ APP_NAME }}"; \
    else \
        printf "Binary not found. Run 'just build' first.\n"; \
        exit 1; \
    fi

# Alias for run
[group("General")]
@start: run

# Run application in development mode with hot reload
[group("General")]
@dev: _require-wails
    @wails3 dev \
        -config ./build/config.yml \
        -port {{ VITE_PORT }}

# Package application into macOS .app bundle
[group("General")]
@package: build
    @printf "Packaging {{ APP_NAME }}.app bundle...\n"
    @rm -rf "{{ BIN_DIR }}/{{ APP_NAME }}.app"
    @mkdir -p "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/MacOS"
    @mkdir -p "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/Resources"
    @cp build/darwin/icons.icns "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/Resources/"
    @if [ -f build/darwin/Assets.car ]; then \
        cp build/darwin/Assets.car "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/Resources/"; \
    fi
    @cp "{{ BIN_DIR }}/{{ APP_NAME }}" "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/MacOS/"
    @cp build/darwin/Info.plist "{{ BIN_DIR }}/{{ APP_NAME }}.app/Contents/"
    @xattr -cr "{{ BIN_DIR }}/{{ APP_NAME }}.app"
    @codesign \
        --force \
        --deep \
        --sign - \
        "{{ BIN_DIR }}/{{ APP_NAME }}.app" 2>/dev/null || true
    @printf "Packaged {{ BIN_DIR }}/{{ APP_NAME }}.app\n"

# Package macOS DMG installer
[group("General")]
@package-dmg: package
    @printf "Packaging {{ APP_NAME }}.dmg installer...\n"
    @wails3 tool package \
        --format dmg \
        --name "{{ APP_NAME }}" \
        --out "{{ BIN_DIR }}" \
        --background "build/darwin/dmg-background.png" \
        --volume-icon "build/darwin/icons.icns" \
        --file-icon "build/darwin/dmg-file-icon.icns" \
        --window-width "540" \
        --window-height "380"
    @printf "Created {{ BIN_DIR }}/{{ APP_NAME }}.dmg\n"

# Remove build artifacts and caches
[group("General")]
@clean:
    @printf "Cleaning build artifacts...\n"
    @rm -rf {{ BIN_DIR }}
    @rm -rf view/dist
    @rm -rf .task
    @go clean -cache
    @printf "Cleaned.\n"

# Tidy Go dependencies
[group("General")]
@tidy:
    @go mod tidy

# Format Go and Frontend code
[group("General")]
@format:
    @if command -v gofumpt >/dev/null 2>&1 && command -v golines >/dev/null 2>&1; then \
        gofumpt -l -w . && golines -m 100 -w .; \
    else \
        go fmt ./...; \
    fi
    @just web-format

# Run linters on Go and Frontend code
[group("General")]
@lint: _ensure-dist
    @if command -v golangci-lint >/dev/null 2>&1; then \
        golangci-lint run ./...; \
    else \
        go vet ./...; \
    fi
    @just web-lint

# Run Go and Frontend unit tests
[group("General")]
@tests: _ensure-dist
    @if command -v gotestsum >/dev/null 2>&1; then \
        gotestsum --format testname ./...; \
    else \
        go test -v ./...; \
    fi
    @just web-test

# -----------------
# Wails & Bindings
# -----------------

# Generate TypeScript bindings from Go services
[group("Wails")]
@bindings: _require-wails
    @wails3 generate bindings \
        -clean=true \
        -d view/bindings \
        -ts \
        -i \
        ./cmd/...

# Generate application icons for macOS (.icns) and Windows (.ico)
[group("Wails")]
@icons: _require-wails
    @cd build && wails3 generate icons \
        -input appicon.png \
        -macfilename darwin/icons.icns \
        -windowsfilename windows/icon.ico \
        -iconcomposerinput appicon.icon \
        -macassetdir darwin

# Update desktop build assets
[group("Wails")]
@update-assets: _require-wails
    @cd build && wails3 update build-assets \
        -name "{{ APP_NAME }}" \
        -binaryname "{{ APP_NAME }}" \
        -config config.yml \
        -dir .
    @rm -rf build/ios

# --------------------------------
# Frontend (React + Vite + Bun)
# --------------------------------

# Install frontend dependencies with Bun
[group("Frontend")]
@web-deps: _require-bun
    @cd view && bun install

# Build frontend production bundle
[group("Frontend")]
@web-build: _require-bun
    @cd view && bun run build

# Run frontend unit tests
[group("Frontend")]
@web-test: _require-bun
    @cd view && bun run test

# Start frontend dev server
[group("Frontend")]
@web-dev: _require-bun
    @cd view && bun run dev \
        --port {{ VITE_PORT }} \
        --strictPort

# Lint frontend code with oxlint
[group("Frontend")]
@web-lint: _require-bun
    @cd view && bun run lint

# Format frontend code with oxfmt
[group("Frontend")]
@web-format: _require-bun
    @cd view && bun run format

# Run frontend typecheck and oxc checks
[group("Frontend")]
@web-check: _require-bun
    @cd view && bun run check:tsc && bun run check:oxc

# --------------------
# Cross-Platform Builds
# --------------------

# Cross-compile Windows binary
[group("Cross-Platform")]
@build-windows: tidy bindings web-build
    @mkdir -p {{ BIN_DIR }}
    @GOOS=windows \
    GOARCH=amd64 \
    CGO_ENABLED=0 \
    go build \
        -tags production \
        -trimpath \
        -buildvcs=false \
        -ldflags="-w -s -H windowsgui" \
        -o "{{ BIN_DIR }}/{{ APP_NAME }}.exe" \
        {{ MAIN_PATH }}
    @printf "Built {{ BIN_DIR }}/{{ APP_NAME }}.exe\n"

# Cross-compile Linux binary
[group("Cross-Platform")]
@build-linux: tidy bindings web-build
    @mkdir -p {{ BIN_DIR }}
    @GOOS=linux \
    GOARCH=amd64 \
    CGO_ENABLED=1 \
    go build \
        -tags production \
        -trimpath \
        -buildvcs=false \
        -ldflags="-w -s" \
        -o "{{ BIN_DIR }}/{{ APP_NAME }}" \
        {{ MAIN_PATH }}
    @printf "Built {{ BIN_DIR }}/{{ APP_NAME }}\n"

# -------------
# Preconditions
# -------------

[private]
@_require-bun:
    @if ! command -v bun >/dev/null 2>&1; then \
        echo "Bun not found. Install from: https://bun.sh"; \
        exit 1; \
    fi

[private]
@_require-wails:
    @if ! command -v wails3 >/dev/null 2>&1; then \
        echo "Wails3 not found. Install with: go install github.com/wailsapp/wails/v3/cmd/wails3@latest"; \
        exit 1; \
    fi

[private]
@_require-lefthook:
    @if ! command -v lefthook >/dev/null 2>&1; then \
        echo "Lefthook not found. Install with: go install github.com/evilmartians/lefthook/v2@latest"; \
        exit 1; \
    fi

[private]
@_ensure-dist:
    @if [ ! -d "view/dist" ] || [ -z "$(ls -A view/dist 2>/dev/null)" ]; then \
        just web-build; \
    fi
