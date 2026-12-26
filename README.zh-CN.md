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

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/desktop-split-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/desktop-split-light.png" />
  <img alt="KnotTidy Windows 桌面应用分屏界面：左侧为 Markdown 编辑器，右侧为思维导图" src="docs/assets/desktop-split-light.png" width="100%" />
</picture>

**将零散的思绪理顺为清晰的思维导图。**  
一款基于 **Tauri 2** 与 **[Markmap](https://markmap.js.org) 1.x**（[GitHub](https://github.com/markmap/markmap)）构建的轻量级、100% 离线、本地优先的 Markdown 思维导图桌面应用。

---

## ✨ 核心特性

- **100% 纯本地离线、零遥测**  
  全程不发起任何网络请求，无外部 CDN、无统计埋点。所有 `@markmap/*`（1.x）依赖与 MathJax 数学公式渲染资源均完整打包至本地。
- **隐私与安全优先**  
  在 WebView 内核层面强制执行严格静态 CSP（`connect-src 'none'`）。v1.0 版本始终拦截 Markdown 中的远程图片（`http://` / `https://`）以防泄露本机 IP，仅安全读取当前打开文档同目录及子目录下的本地相对路径图片。
- **左右分屏实时编辑**  
  左侧编辑 Markdown，右侧实时渲染脑图。支持「仅编辑 / 左右分屏 / 仅脑图」三态切换、未保存修改保护及外部文件变更自动监听。
- **长节点自动换行与有序列表编号**  
  长节点默认按 **360px** 换行。脑图角落的吸附滑块提供 `240 / 320 / 400 / 520 / 关闭`，也可通过 Markmap 原生 YAML 选项 `markmap.maxWidth` 覆盖。有序列表保留 `1.`、`2.`、`3.` 编号（含嵌套列表），且不会改写磁盘上的 `.md` 文件。
- **Quiet Clarity（D-v2）配色与纸面**  
  有序 8 色分支调色板为顶层分支着色，子节点继承该颜色。浅色模式使用 **Warm Paper**（`#F8F6F2`），深色模式使用 **Deep Warm Charcoal**（`#181715`）。文字使用零打包的中西文回退字体栈。
- **编辑锁定**  
  `Ctrl+L` / `Cmd+L` 将文档设为只读，避免误改或覆盖保存。复制、导出、平移/缩放与外部重载仍可用。空白画布平移时显示 `grab` / `grabbing` 光标。
- **内置主题与布局**  
  无缝切换 Markmap 1.x 原生 **Classic**、**Cards**、**Minimal** 三套主题（支持明暗模式），以及 Markmap 原生 **Tree**、**Two-Sided**、**Org-Chart** 布局。
- **纯本地多格式导出**  
  支持一键导出完全离线的单文件 `.html`、矢量 `.svg`，以及 `1x` / `2x` / `3x` 高清 `.png`。离线 HTML 导出会合并视图设置并保留用户自定义 YAML frontmatter。实时预览、SVG、PNG 与 HTML 导出使用相同的换行、主题与配色。
- **六语言界面**  
  可在简体中文、English、繁體中文、日本語、한국어与 Español 之间即时切换，偏好设置持久化保存在本地。

## 预览

Quiet Clarity（D-v2）8 色分支调色板：

![Palette D-v2](docs/assets/palette-d-v2.svg)

<details>
<summary>SVG 导出样例（基于 <code>docs/assets/preview-demo.md</code> 的浅色 / 深色渲染）</summary>

以下浅色 / 深色脑图由公开演示文稿 [`docs/assets/preview-demo.md`](docs/assets/preview-demo.md) 渲染：

![KnotTidy 浅色预览](docs/assets/preview-light.svg)

![KnotTidy 深色预览](docs/assets/preview-dark.svg)

</details>

---

## 🛠️ 技术栈

- **桌面端内核**：Rust + [Tauri 2](https://tauri.app "Tauri 2 官网")
- **前端工程**：Vite + TypeScript
- **脑图渲染**：[Markmap](https://markmap.js.org) 1.x（[GitHub](https://github.com/markmap/markmap)）— `@markmap/parse`、`@markmap/render`、`@markmap/view`、`@markmap/canvas`、`@markmap/page`、`@markmap/toolbar`、`@markmap/plugin-math`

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

## 🙏 致谢与声明

KnotTidy 使用了以下开源项目：

- [Markmap](https://github.com/markmap/markmap)（作者 Gerald，MIT 协议）— 思维导图解析与渲染（[markmap.js.org](https://markmap.js.org)）
- [Tauri](https://tauri.app) — 桌面应用框架，MIT / Apache-2.0
- [MathJax](https://www.mathjax.org) — 离线数学公式渲染，Apache-2.0

KnotTidy 是基于 Markmap 渲染引擎构建的独立桌面客户端，与 Markmap 项目不存在关联，也未获得其赞助或背书。

第三方许可证文本与版权声明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

---

## 📄 开源协议

本项目采用 MIT 协议。详见 [LICENSE](./LICENSE)。

第三方许可证与声明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
