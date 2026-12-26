# Product Requirements Document (PRD): KnotTidy Desktop (v1.0 MVP)

## 1. Product Overview

**KnotTidy** is a 100% local, zero-network, zero-telemetry minimalist desktop Markdown mind-mapping application that transforms raw Markdown notes into clean, interactive mind maps in real time. Version 1.0 focuses strictly on the desktop GUI (CLI and TUI modes are deferred to future releases).

- **Core Positioning**: Open-and-use, strictly local data storage, ultra-low memory footprint, and air-gapped Markdown mind-map viewer and editor.
- **Initial Target Platform**: Windows (`.msi` / `.exe`, reusing system WebView2, installer size target under 10 MB). The codebase and architecture must remain cross-platform ready for future macOS and Linux builds.

---

## 2. Functional Specifications (GUI MVP)

### 2.1 File Management & Lifecycle
- **Basic File Operations**: Support New, Open, Save (`Ctrl+S`), and Save As (`Ctrl+Shift+S`) for local `.md` files.
- **Drag-and-Drop & Recent Files**: Support dragging and dropping a local `.md` file directly onto the application window to open it. Persist the 10 most recently opened file paths locally (with an option to clear history).
- **Unsaved Changes Protection (Dirty State)**: Display a `*` indicator next to the filename in the window title bar whenever the buffer has unsaved edits. Before executing New, Open, or Close Window with unsaved changes, prompt a confirmation dialog (`Save` / `Don't Save` / `Cancel`).
- **External File Change Watching**: Watch the currently opened `.md` file for external modifications.
  - Auto-reload the latest content when there are no local unsaved changes.
  - If local unsaved edits exist, show a non-blocking banner at the top letting the user choose whether to reload and overwrite or keep local edits.
  - **Self-Write Guard**: Ignore filesystem watcher events caused by KnotTidy's own saves (`Ctrl+S` / `Save As`) using a short self-write guard window and/or content-hash comparison so saving never falsely triggers an external-change prompt.

### 2.2 Split-View Editing & View Modes
- **Three-State View Toggle**: Toolbar controls and shortcut (`Ctrl+\`) switch seamlessly between **Editor Only**, **Split View**, and **Map Only**.
- **Resizable Split Pane**: In Split View, users can drag the center divider to adjust the editor/map width ratio, with the ratio persisted locally.
- **Lightweight Markdown Editor**: Left pane provides basic Markdown syntax highlighting, line numbers, and `Tab` / `Shift+Tab` indentation. Edits are debounced (`150ms`) before re-rendering the mind map on the right.

### 2.3 Mind Map Interaction, Layouts & Visual Themes
- **Canvas Interaction**: Mouse-wheel zoom, drag-to-pan, click nodes to fold/unfold subtrees, and toolbar/shortcut (`Ctrl+0`) fit-to-window centering.
- **Built-in Layouts**: Expose Markmap 1.x native layouts (`tree`, `two-sided`, `org-chart`) plus quick fold-by-depth controls (levels 1–4).
- **Built-in Visual Themes & Color Schemes**: Toolbar provides a theme selector and color-scheme toggle (`Light` / `Dark` / `Follow System`), leveraging Markmap 1.x's native theme and color-scheme rendering (`classic`, `cards`, `minimal`) with clean re-layout and `fit()` on switch:
  1. **`classic`**: Traditional colored branch underlines with curved links and high information density.
  2. **`cards`**: Rounded card nodes with clear hierarchy boundaries and clean link attachment.
  3. **`minimal`**: Low-noise monochrome styling emphasizing typography and outline hierarchy.

### 2.4 Bilingual GUI (English / Simplified Chinese)
- **Instant Language Switching**: Top toolbar toggle between `English` and `简体中文`. All menus, toolbar tooltips, dialogs, banners, and settings update immediately without restarting.
- **Persistence**: On first launch, follow the OS locale (defaulting to `English` for non-Chinese locales). Persist manual language choices in local settings.

### 2.5 Strictly Local Multi-Format Export
All exports execute locally across the frontend and Rust backend with zero network calls, preserving the currently active theme (`classic` / `cards` / `minimal`), layout, and color scheme (`Light` / `Dark`):
- **Single-File Offline `.html`**: Use `@markmap/page` (1.x) / bundled local runtime assets to output one self-contained `.html` file (with all scripts, styles, math assets, and local images inlined) that opens interactively on any air-gapped machine.
- **Vector `.svg`**: Export clean standard `.svg` with embedded styles and inlined local assets so it renders consistently in browsers and vector editors.
- **High-DPI `.png`**: Render via `@markmap/canvas` (1.x) with selectable `1x` / `2x` / `3x` scale factors and save losslessly to disk.

---

## 3. Hard Security & Offline Constraints

1. **Zero Outbound Network Requests**: The application must never initiate HTTP/HTTPS requests. No auto-update checks, no telemetry, and no third-party analytics SDKs.
2. **100% Local Asset Bundling**: Bundle all `@markmap/*` (1.x) packages and `@markmap/plugin-math` (1.x) local math rendering assets (MathJax and fonts) at build time. Never reference `jsdelivr`, `unpkg`, or any external CDN.
3. **Strict Static WebView CSP**: Enforce the following static Content Security Policy in `tauri.conf.json` (`app.security.csp`) to block all external network access at the WebView kernel level:
   ```text
   default-src 'self'; connect-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self';
   ```
4. **Remote Images Always Blocked in v1.0 MVP (Anti-IP-Leak)**: Because Tauri's `app.security.csp` is static and cannot be relaxed safely at runtime, v1.0 MVP permanently blocks remote images (`http://` / `https://`) in Markdown and replaces them with a local safe placeholder. (If an opt-in remote image loader is ever desired in a future release, it must be proxied explicitly via the Rust backend into `blob:`/`data:` rather than relaxing WebView CSP.)
5. **Scoped Local Relative Images (Anti-Path-Traversal)**: When a Markdown file references a local relative image (e.g., `./assets/diagram.png`), resolve and canonicalize the path on the Rust side and **only** allow files inside the opened `.md` file's directory or its subdirectories (rejecting `../` traversal and symlinks escaping that root). Serve approved images to the WebView as `blob:`/`data:` URLs and inline them during `.html` / `.svg` / `.png` export.
6. **Minimal Filesystem Permissions**: Rust backend only reads and writes explicit file paths selected or dropped by the user via Tauri's official `dialog` and `fs` plugins (plus scoped relative images as defined above). Never scan arbitrary directories.

---

## 4. Technical Architecture & Engineering Standards

- **Desktop Framework**: Tauri 2 (Rust backend + native OS WebView2 on Windows)
- **Frontend Stack**: Vite + TypeScript + CSS custom properties for UI chrome theming (`Light` / `Dark`)
- **Core Rendering Pipeline (`@markmap/*` 1.x)**:
  - `@markmap/parse`: Markdown-to-tree parsing with built-in raw HTML sanitization.
  - `@markmap/render` & `@markmap/view`: Native themes (`classic`, `cards`, `minimal`), layouts (`tree`, `two-sided`, `org-chart`), and interactive SVG rendering.
  - `@markmap/canvas`: Canvas renderer and high-DPI PNG export.
  - `@markmap/page`: Standalone offline single-file HTML generation.
  - `@markmap/toolbar`: Built-in zoom, fold, and fit controls.
  - `@markmap/plugin-math`: Offline LaTeX math rendering (MathJax assets bundled locally).
- **Local Preferences Storage**: Tauri `plugin-store` (or local app-config JSON) storing UI language, theme, color scheme, layout, split-pane ratio, and recent file list.
