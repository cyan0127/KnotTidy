# KnotTidy Markdown Writing Guide

**English** | [简体中文](./MARKDOWN_GUIDE.zh-CN.md)

KnotTidy turns standard Markdown documents into interactive mind maps using **Markmap 1.x**. This guide covers the Markdown syntax that shapes branches, nodes, notes, math, images, and visual options.

---

## 1. Headings (Main Branches)

Headings form the primary hierarchy of your mind map. Use `#` followed by a space:

| Syntax | Meaning | Role in Mind Map |
| --- | --- | --- |
| `# Title` | Level 1 heading (H1) | Root node of the mind map |
| `## Section` | Level 2 heading (H2) | First-level main branch |
| `### Topic` | Level 3 heading (H3) | Second-level branch |
| `#### Subtopic` | Level 4 heading (H4) | Third-level branch |
| `##### Detail` | Level 5 heading (H5) | Fourth-level branch |
| `###### Note` | Level 6 heading (H6) | Fifth-level branch |

Example:

```markdown
# Project Plan

## Research
### User Interviews
### Competitor Analysis

## Execution
### Milestones
```

---

## 2. Lists (Child Branches)

Unordered lists (`-`, `*`, `+`) and ordered lists (`1.`, `2.`) become child branches under the current heading. Indent with **2 or 4 spaces** (or `Tab` in KnotTidy) to nest deeper levels.

```markdown
## Weekly Tasks

- Design
  - Wireframes
  - Dark mode colors
- Engineering
  1. Set up Tauri 2 shell
  2. Wire offline export
```

### Task Lists (Checkboxes)

```markdown
## Release Checklist

- [x] Verify static CSP
- [x] Bundle MathJax locally
- [ ] Smoke-test portable zip on Windows
```

---

## 3. Inline Text Formatting

Standard inline Markdown formatting works inside headings and list items:

| Syntax | Result |
| --- | --- |
| `**bold**` | **bold** |
| `*italic*` | *italic* |
| `~~strikethrough~~` | ~~strikethrough~~ |
| `` `inline code` `` | `inline code` |
| `==highlight==` | Highlighted text |
| `[Link label](https://example.com)` | Clickable link |

---

## 4. Notes, Paragraphs, Quotes & Code Blocks

In Markmap 1.x, non-heading / non-list content attached to a node (such as paragraphs, blockquotes, tables, or fenced code blocks) stays attached to that branch as a note (popover) so the map remains clean.

### Fenced Code Block

````markdown
## Build Command

```bash
npm run tauri build
```
````

### Blockquote

```markdown
## Design Principle

> Keep all notes strictly local and offline.
```

### Table

```markdown
## Export Formats

| Format | Offline Interactive | Editable Vector |
| --- | --- | --- |
| `.html` | Yes | No |
| `.svg` | No | Yes |
| `.png` | No | No |
```

---

## 5. Math Formulas (LaTeX / MathJax)

KnotTidy bundles MathJax locally for 100% offline math rendering:

- **Inline math**: wrap with `$ ... $`, e.g. `Euler's identity: $e^{i\pi} + 1 = 0$`
- **Block math**: wrap with `$$` on separate lines:

```markdown
## Formula

$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$
```

---

## 6. Images (Offline & Security Rules)

Use standard Markdown image syntax:

```markdown
![Architecture diagram](./assets/architecture.png)
```

Because KnotTidy v1.0 is strictly offline and enforces anti-IP-leak protection:
- **Allowed**: Local relative images located in the **same directory or subdirectories** as the opened `.md` file (e.g., `./img/chart.png`, `assets/logo.png`). They are also embedded automatically during `.html`, `.svg`, and `.png` export.
- **Blocked**: Remote URLs (`http://`, `https://`, `//`) are always blocked and shown as a safe local placeholder.
- **Rejected**: Absolute paths (`C:\...`, `/...`) and parent-directory traversal (`../...`) are rejected for security.

---

## 7. Folding Nodes & Document Frontmatter

### Fold a Specific Node by Default

Add `<!-- markmap: fold -->` at the end of a heading or list item to start that branch collapsed:

```markdown
## Archive <!-- markmap: fold -->
- 2025 Notes
- 2024 Notes
```

### Document-Level Frontmatter Options

You can set default theme, layout, color scheme, and fold depth at the very top of a `.md` file using YAML frontmatter:

```markdown
---
markmap:
  theme: cards          # classic | cards | minimal
  layout: two-sided     # tree | two-sided | org-chart
  colorScheme: auto     # light | dark | auto
  foldLevel: 2          # collapse branches deeper than level 2
  maxWidth: 360         # wrap width in px; 0 disables wrapping
---

# My Mind Map
```

---

## 8. Useful Keyboard Shortcuts in KnotTidy

| Shortcut | Action |
| --- | --- |
| `Ctrl+S` | Save current `.md` file |
| `Ctrl+Shift+S` | Save As |
| `Ctrl+\` | Cycle view mode (Editor / Split / Map) |
| `Ctrl+0` | Fit mind map to window |
| `Ctrl+L` | Toggle Edit Lock (read-only) |
| `Tab` / `Shift+Tab` | Indent / outdent lines in editor |
