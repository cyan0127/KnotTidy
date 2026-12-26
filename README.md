# KnotTidy

**English** | [简体中文](./README.zh-CN.md)

```text
  ╭─────────────────────────────────────────────────────────────────────╮
  │   _  __            _  _____ _     _                                 │
  │  | |/ /_ __   ___ | ||_   _(_) __| |_   _                           │
  │  | ' /| '_ \ / _ \| __|| | | |/ _` | | | |                          │
  │  | . \| | | | (_) | |_ | | | | (_| | |_| |                          │
  │  |_|\_\_| |_|\___/ \__||_| |_|\__,_|\__, |                          │
  │                                     |___/                           │
  │                                          ╭──● [IDEA_A] ── [LEAF_1]  │
  │   ~≈✕≈~  (chaos)  ══▶  [ parser ]  ─────┼──● [IDEA_B]              │
  │   ≈✕~≈✕                                 ╰──● [IDEA_C] ── [LEAF_2]  │
  │                                                                     │
  │   engine: tauri-2 + markmap // network: 0 requests // mode: local   │
  ╰─────────────────────────────────────────────────────────────────────╯
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/desktop-split-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/desktop-split-light.png" />
  <img alt="KnotTidy Windows desktop app in split view, with the Markdown editor on the left and the mind map on the right" src="docs/assets/desktop-split-light.png" width="100%" />
</picture>

**Untangle messy thoughts into clean mind maps.**  
A lightweight, 100% offline, local-first Markdown mind-mapping desktop application built with **Tauri 2** and **[Markmap](https://markmap.js.org) 1.x** ([GitHub](https://github.com/markmap/markmap)).

---

## ✨ Features

- **100% Offline & Zero Telemetry**  
  No network requests, no external CDNs, and no tracking. All `@markmap/*` (1.x) packages and MathJax math rendering assets are bundled locally.
- **Privacy & Security First**  
  Enforces a strict static Content Security Policy (CSP) at the WebView level (`connect-src 'none'`). Remote images (`http://` / `https://`) are always blocked in v1.0 to prevent IP leakage, while local relative images are safely scoped to the opened document's directory.
- **Split-View Live Editing**  
  Edit Markdown on the left and watch your mind map render in real time on the right. Supports Editor-only, Split, and Map-only view modes, unsaved-change protection, and external file watching.
- **Readable wrapping & ordered lists**  
  Long nodes wrap at a **360px** default. A map-corner snap slider offers `240 / 320 / 400 / 520 / off`, and the Markmap native YAML option `markmap.maxWidth` can override the wrap width. Ordered lists keep `1.`, `2.`, `3.` numbering, including nested lists, without rewriting the `.md` file on disk.
- **Quiet Clarity (D-v2) palette & surfaces**  
  An ordered 8-hue branch palette colors top-level branches, and descendants inherit that color. Light mode uses **Warm Paper** (`#F8F6F2`); dark mode uses **Deep Warm Charcoal** (`#181715`). Text uses a zero-bundled CJK/Latin font fallback stack.
- **Edit Lock**  
  `Ctrl+L` / `Cmd+L` makes the document read-only so accidental edits and overwrites are blocked. Copy, export, pan/zoom, and external reload still work. The empty canvas uses `grab` / `grabbing` cursors while panning.
- **Built-in Themes & Layouts**  
  Switch seamlessly between Markmap 1.x native **Classic**, **Cards**, and **Minimal** themes (with Light/Dark mode) and Markmap native **Tree**, **Two-Sided**, and **Org-Chart** layouts.
- **Standalone Offline Export**  
  Export as a single self-contained `.html` file (works completely offline), vector `.svg`, or high-DPI `.png` (`1x` / `2x` / `3x`). Offline HTML export merges view settings into YAML frontmatter and keeps user-defined fields. Live view, SVG, PNG, and HTML exports render with the same wrap, theme, and palette settings.
- **Six-language UI**  
  Instant switching among Simplified Chinese, English, Traditional Chinese, Japanese, Korean, and Spanish with persistent local preferences.

## Preview

Quiet Clarity (D-v2) 8-hue branch palette:

![Palette D-v2](docs/assets/palette-d-v2.svg)

<details>
<summary>SVG export samples (light & dark renders from <code>docs/assets/preview-demo.md</code>)</summary>

Light and dark mind-map renders from the public demo fixture in [`docs/assets/preview-demo.md`](docs/assets/preview-demo.md):

![KnotTidy light preview](docs/assets/preview-light.svg)

![KnotTidy dark preview](docs/assets/preview-dark.svg)

</details>

---

## 🛠️ Tech Stack

- **Core**: Rust + [Tauri 2](https://tauri.app "Tauri 2 official website")
- **Frontend**: Vite + TypeScript
- **Rendering**: [Markmap](https://markmap.js.org) 1.x ([GitHub](https://github.com/markmap/markmap)) — `@markmap/parse`, `@markmap/render`, `@markmap/view`, `@markmap/canvas`, `@markmap/page`, `@markmap/toolbar`, `@markmap/plugin-math`

---

## 🚀 Development

```bash
npm install
npm run tauri dev
```

```bash
npm run typecheck
npm test
npm run build
npm run tauri build
```

Pull requests and `main` run the fast CI gate. Pushing an annotated `vMAJOR.MINOR.PATCH` tag builds the Windows `.msi` / `.exe` installers and a portable `KnotTidy-portable-win-x64.zip`. Portable mode stores preferences in a local `data/` folder when `portable.flag`, `portable.txt`, or `data/` sits next to `KnotTidy.exe`.

## 📋 Documentation

- [Markdown Writing Guide](./docs/MARKDOWN_GUIDE.md) ([简体中文](./docs/MARKDOWN_GUIDE.zh-CN.md))
- [Product Requirements Document (v1.0 MVP)](./PRD.md)
- [Contributing](./CONTRIBUTING.md)
- [GitHub Flow](./docs/GITHUB_FLOW.md)
- [Desktop QA checklist](./docs/DESKTOP_QA.md)

---

## 🙏 Credits & Acknowledgements

KnotTidy is built with these open-source projects:

- [Markmap](https://github.com/markmap/markmap) by Gerald, MIT License — mind-map parsing and rendering ([markmap.js.org](https://markmap.js.org))
- [Tauri](https://tauri.app) — desktop application framework, MIT / Apache-2.0
- [MathJax](https://www.mathjax.org) — offline math rendering, Apache-2.0

KnotTidy is an independent desktop client built on top of the Markmap rendering engine, and is not affiliated with, sponsored by, or endorsed by the Markmap project.

Third-party license texts and copyright notices are collected in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](./LICENSE).

Third-party licenses and notices: [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
