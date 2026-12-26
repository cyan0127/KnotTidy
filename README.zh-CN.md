# KnotTidy

[English](./README.md) | **简体中文**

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

**将零散的思绪理顺为清晰的思维导图。**  
一款基于 **Tauri 2** 与 **Markmap 1.x** 构建的轻量级、100% 离线、本地优先的 Markdown 思维导图桌面应用。

---

## ✨ 核心特性

- **100% 纯本地离线、零遥测**  
  全程不发起任何网络请求，无外部 CDN、无统计埋点。所有 `@markmap/*`（1.x）依赖与 MathJax 数学公式渲染资源均完整打包至本地。
- **隐私与安全优先**  
  在 WebView 内核层面强制执行严格静态 CSP（`connect-src 'none'`）。v1.0 版本始终拦截 Markdown 中的远程图片（`http://` / `https://`）以防泄露本机 IP，仅安全读取当前打开文档同目录及子目录下的本地相对路径图片。
- **左右分屏实时编辑**  
  左侧编辑 Markdown，右侧实时渲染脑图。支持「仅编辑 / 左右分屏 / 仅脑图」三态切换、未保存修改保护及外部文件变更自动监听。
- **内置主题与布局**  
  无缝切换 Markmap 1.x 原生 **Classic**、**Cards**、**Minimal** 三套主题（支持明暗模式），以及 **Tree**、**Two-Sided**、**Org-Chart** 布局。
- **纯本地多格式导出**  
  支持一键导出完全离线的单文件 `.html`、矢量 `.svg`，以及 `1x` / `2x` / `3x` 高清 `.png`。
- **六语言界面**  
  可在简体中文、English、繁體中文、日本語、한국어与 Español 之间即时切换，偏好设置持久化保存在本地。

## 预览

以下浅色 / 深色脑图由公开演示文稿 [`docs/assets/preview-demo.md`](docs/assets/preview-demo.md) 渲染：

![KnotTidy 浅色预览](docs/assets/preview-light.svg)

![KnotTidy 深色预览](docs/assets/preview-dark.svg)

![Palette D-v2](docs/assets/palette-d-v2.svg)

---

## 🛠️ 技术栈

- **桌面端内核**：Rust + [Tauri 2](https://tauri.app "Tauri 2 官网")
- **前端工程**：Vite + TypeScript
- **脑图渲染**：`@markmap/parse`、`@markmap/render`、`@markmap/view`、`@markmap/canvas`、`@markmap/page`、`@markmap/toolbar`、`@markmap/plugin-math`（1.x）

---

## 🚀 开发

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

Pull Request 与 `main` 会跑快速 CI。推送带注释的 `vMAJOR.MINOR.PATCH` 标签后，会构建 Windows `.msi` / `.exe` 安装包，以及便携版 `KnotTidy-portable-win-x64.zip`。当 `KnotTidy.exe` 旁存在 `portable.flag`、`portable.txt` 或 `data/` 目录时，偏好设置会写入本地 `data/` 文件夹。

## 📋 相关文档

- [Markdown 编写指南（简体中文）](./docs/MARKDOWN_GUIDE.zh-CN.md)（[English](./docs/MARKDOWN_GUIDE.md)）
- [产品需求文档（v1.0 MVP，英文版）](./PRD.md)
- [贡献指南](./CONTRIBUTING.md)
- [GitHub Flow](./docs/GITHUB_FLOW.md)
- [桌面端 QA 清单](./docs/DESKTOP_QA.md)

---

## 📄 开源协议

MIT
