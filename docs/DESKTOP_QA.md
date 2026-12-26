# Desktop QA checklist

Manual Windows checks for release candidates and desktop-facing PRs. Tick items after you verify them on a real Windows build (installer or portable zip from `release.yml` / a `v*` tag).

**Conventions**
- Prefer a clean Windows VM or spare user profile so AppData leftovers do not hide portable-mode bugs.
- Test both the installed app (`.msi` or NSIS `.exe`) and the portable zip (`KnotTidy.exe` + `portable.flag`).
- Keep a small fixture folder with a Markdown file, a relative image under `./assets/`, and a document that references a remote `https://` image.
- Record the tag or commit, Windows version, and any failure notes in the PR or release issue.

---

## Installer and portable mode

- [ ] `.msi` installs KnotTidy and launches from the Start Menu.
- [ ] NSIS `.exe` installs KnotTidy and launches.
- [ ] Installed (non-portable) mode stores preferences in the OS app-config directory, not next to the executable.
- [ ] Portable zip extracts to a folder containing `KnotTidy.exe`, `portable.flag`, and `README.txt`.
- [ ] Launching the portable build creates a local `data/` folder beside `KnotTidy.exe`.
- [ ] Language, theme, layout, split ratio, and recent files persist in portable `data/` after quit and relaunch.
- [ ] Deleting `portable.flag` and `data/` returns the same executable to standard AppData storage.

## File open, save, save-as, drag-and-drop

- [ ] **Open** loads a local `.md` file and renders the mind map.
- [ ] **Save** (`Ctrl+S`) writes the current buffer back to the opened path.
- [ ] **Save As** (`Ctrl+Shift+S`) writes a new path and continues editing that file.
- [ ] Dragging a `.md` file onto the window opens it.
- [ ] Recent files lists the opened path and can reopen it.
- [ ] **New** starts an untitled buffer after any unsaved-change prompt.

## Unsaved `*` close/switch guard

- [ ] Editing the buffer adds a `*` prefix to the window title.
- [ ] Saving clears the `*` from the title.
- [ ] **New**, **Open**, opening a recent file, and dropping another Markdown file prompt **Save** / **Don't Save** / **Cancel** when the buffer is dirty.
- [ ] Closing the window with unsaved edits shows the same prompt; **Cancel** keeps the window open.
- [ ] **Don't Save** discards the dirty buffer and continues the requested action.

## External file watcher

- [ ] With a clean buffer, editing the opened file in another editor reloads KnotTidy automatically.
- [ ] With local unsaved edits, an external change shows the non-blocking banner with **Reload** and **Keep local edits**.
- [ ] Saving from KnotTidy (`Ctrl+S` / Save As) does **not** raise the external-change banner (self-write loop stays closed).

## Offline HTML export

- [ ] Export **Offline HTML** and disconnect the machine from the network.
- [ ] Open the exported `.html` file while disconnected: the mind map, toolbar, and math still render.
- [ ] The exported file does not request CDN or other remote script/style/image URLs.

## Remote image blocking

- [ ] A Markdown image that uses `http://` or `https://` is replaced with the local blocked-image placeholder.
- [ ] The desktop app does not fetch that remote image (no unexpected network request / IP leak).

## Local relative images and inlined HTML export

- [ ] A relative image such as `./assets/diagram.png` next to the opened `.md` file renders in the map.
- [ ] Paths that escape the document directory (`../` or a symlink outside the root) do not render.
- [ ] Offline HTML export inlines the local relative image so the `.html` file still shows it after the original image file is moved away.

## Language switching (6 locales)

- [ ] The toolbar language control switches the UI among **简体中文**, **English**, **繁體中文**, **日本語**, **한국어**, and **Español** without a restart.
- [ ] Menus, tooltips, dialogs, banners, wrap settings, Edit Lock, and the unsaved-change prompt all update.
- [ ] The chosen language persists after quit and relaunch.

## v0.1.1 rendering, wrap, lock, and theme

- [ ] Long CJK/Latin nodes wrap at the default **360px** width.
- [ ] The map-corner **View** popover snap slider offers **240 / 320 / 400 / 520 / no wrap**, updates the live map immediately, and persists in `settings.json`.
- [ ] YAML frontmatter `markmap.maxWidth` overrides the global wrap width.
- [ ] Ordered lists keep `1.`, `2.`, `3.` numbering, including nested ordered lists, without changing the `.md` source.
- [ ] Descendants inherit the top-level branch color from Palette D-v2.
- [ ] Light mode uses Warm Paper surfaces; dark mode uses Deep Warm Charcoal surfaces.
- [ ] **Edit Lock** (`Ctrl+L` / `Cmd+L`) makes the editor read-only, blocks overwrite save, and still allows copy, Save As, export, pan/zoom, and external reload.
- [ ] Empty mind-map canvas shows a grab cursor; dragging shows grabbing; nodes and fold handles stay pointer.

## Light / dark themes

- [ ] Color scheme **Light** applies the light chrome and map colors.
- [ ] Color scheme **Dark** applies the dark chrome and map colors.
- [ ] **Follow System** tracks the Windows light/dark preference.
- [ ] Markmap themes **Classic**, **Cards**, and **Minimal** each re-layout cleanly after a switch.

---

## Sign-off

| Build | Result | Notes |
|-------|--------|-------|
| Installer (`.msi` / `.exe`) |  |  |
| Portable zip |  |  |

When done, reply in chat or on the PR with which boxes you ticked and anything that failed.
