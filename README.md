# KnotTidy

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

**Untangle messy thoughts into clean mind maps.**  
A lightweight, 100% offline, local-first Markdown mind-mapping desktop application built with **Tauri 2** and **Markmap**.

---

## ✨ Features

- **100% Offline & Zero Telemetry**  
  No network requests, no external CDNs, and no tracking. All assets (including KaTeX math fonts) are bundled locally.
- **Privacy & Security First**  
  Blocks remote images in Markdown by default to prevent IP leakage, with a strict Content Security Policy (CSP) enforced at the WebView level.
- **Split-View Live Editing**  
  Edit Markdown on the left and watch your mind map render in real time on the right. Supports Editor-only, Split, and Map-only view modes.
- **Built-in Visual Themes**  
  Switch seamlessly between **Classic**, **Cards**, and **Minimal** themes with full Light and Dark mode support.
- **Standalone Offline Export**  
  Export as a single self-contained `.html` file (works completely offline), vector `.svg`, or high-DPI `.png`.
- **Bilingual UI**  
  Instant switching between English and Simplified Chinese with persistent local preferences.

---

## 🛠️ Tech Stack

- **Core**: Rust + [Tauri 2](https://tauri.app "Tauri 2 official website")
- **Frontend**: Vite + TypeScript
- **Rendering**: `@markmap/parse`, `@markmap/view`, `@markmap/toolbar`, `@markmap/plugin-math` (1.x)

---

## 📄 License

MIT
