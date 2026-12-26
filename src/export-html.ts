import { createPage } from "@markmap/page";
import clientMath from "@markmap/page/client-math.js?raw";
import {
  CARD_NODE_PADDING,
  FONT_FALLBACK_STACK,
  MARKMAP_SYSTEM_FONT,
  mergeExportFrontmatter,
  offlineHtmlChrome,
  resolveRenderConfig,
  type ViewRenderSettings,
} from "./render-pipeline";
import type { ColorSchemePref, LayoutName, ThemeName } from "./types";

export interface HtmlExportOptions {
  title: string;
  markdown: string;
  images: Record<string, string>;
  theme: ThemeName;
  layout: LayoutName;
  colorScheme: ColorSchemePref;
  maxWidth: number;
}

const CDN_PATTERN = /jsdelivr|unpkg|cdnjs|cdn\.jsdelivr|esm\.sh|googleapis|gstatic/i;
const REMOTE_ASSET_PATTERN =
  /<(?:script|link|img|image|source)\b[^>]*(?:src|href)\s*=\s*["']https?:/i;

export function resolvedColorScheme(pref: ColorSchemePref): "light" | "dark" | "auto" {
  if (pref === "system") return "auto";
  return pref;
}

export function applyExportFrontmatter(
  markdown: string,
  options: Pick<HtmlExportOptions, "theme" | "layout" | "colorScheme" | "maxWidth">,
): string {
  return mergeExportFrontmatter(markdown, {
    theme: options.theme,
    layout: options.layout,
    colorScheme: options.colorScheme,
    maxWidth: options.maxWidth,
  });
}

function patchOfflineClient(script: string): string {
  return script
    .replaceAll(MARKMAP_SYSTEM_FONT, FONT_FALLBACK_STACK)
    .replaceAll("padding:[6,12,6,12]", `padding:[${CARD_NODE_PADDING.join(",")}]`);
}

function offlineHtmlRuntime(options: HtmlExportOptions): string {
  const config = resolveRenderConfig(options.markdown, options);
  const light = resolveRenderConfig(options.markdown, { ...options, colorScheme: "light" });
  const dark = resolveRenderConfig(options.markdown, { ...options, colorScheme: "dark" });
  return `
<script>
(() => {
  const LIGHT = ${JSON.stringify({
    canvas: light.surfaces.canvas,
    text: light.surfaces.text,
    node: light.surfaces.node,
    muted: light.surfaces.muted,
    palette: light.palette,
  })};
  const DARK = ${JSON.stringify({
    canvas: dark.surfaces.canvas,
    text: dark.surfaces.text,
    node: dark.surfaces.node,
    muted: dark.surfaces.muted,
    palette: dark.palette,
  })};
  const FONT = ${JSON.stringify(FONT_FALLBACK_STACK)};
  const PREF = ${JSON.stringify(resolvedColorScheme(config.colorScheme))};
  const scheme = () => {
    if (PREF === "dark") return DARK;
    if (PREF === "light") return LIGHT;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? DARK : LIGHT;
  };
  const apply = () => {
    const view = document.querySelector("markmap-view");
    const svg = view && view.shadowRoot && view.shadowRoot.querySelector("svg");
    if (!svg) return;
    const tokens = scheme();
    svg.style.setProperty("--mm-bg", tokens.canvas);
    svg.style.setProperty("--mm-text", tokens.text);
    svg.style.setProperty("--mm-card-bg", tokens.node);
    svg.style.setProperty("--mm-toggle-bg", tokens.node);
    svg.style.setProperty("--mm-edge", tokens.muted);
    tokens.palette.forEach((color, index) => {
      svg.style.setProperty("--mm-branch-" + index, color);
    });
    svg.style.fontFamily = FONT;
    svg.querySelectorAll("text, tspan").forEach((node) => {
      node.style.fontFamily = FONT;
    });
    svg.querySelectorAll('g[data-key^="edge:"]').forEach((node) => {
      node.setAttribute("opacity", "0.65");
    });
    const tree = view.mm && view.mm.tree;
    if (tree) {
      const indexById = new Map();
      const walk = (node, top) => {
        if (top != null) indexById.set(node.id, top);
        (node.children || []).forEach((child, index) => {
          walk(child, top == null ? index : top);
        });
      };
      walk(tree, null);
      svg.querySelectorAll("[data-node-id]").forEach((group) => {
        const id = group.getAttribute("data-node-id");
        if (!id || id === "root" || !indexById.has(id)) return;
        const paint = "var(--mm-branch-" + (indexById.get(id) % tokens.palette.length) + ")";
        group.querySelectorAll("[style]").forEach((node) => {
          const style = node.getAttribute("style") || "";
          node.setAttribute("style", style.replace(/var\\(--mm-branch-\\d+\\)/g, paint));
        });
      });
    }
    svg.style.cursor = "grab";
  };
  const view = document.querySelector("markmap-view");
  if (view) {
    view.addEventListener("render", apply);
    new MutationObserver(apply).observe(view, { childList: true, subtree: true });
  }
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
  apply();
})();
</script>`;
}

export function buildOfflineHtml(options: HtmlExportOptions): string {
  const markdown = applyExportFrontmatter(options.markdown, options);
  const config = resolveRenderConfig(options.markdown, options);
  const html = createPage({
    title: options.title,
    data: {
      markdown,
      images: options.images,
      toolbar: true,
    },
    script: patchOfflineClient(clientMath),
  });
  return html
    .replace(
      "markmap-view { height: 100%; }",
      `markmap-view { height: 100%; }\n${offlineHtmlChrome(config)}`,
    )
    .replace("</body>", `${offlineHtmlRuntime(options)}\n</body>`);
}

export function htmlHasExternalNetworkAssets(html: string): boolean {
  if (CDN_PATTERN.test(html)) return true;
  if (REMOTE_ASSET_PATTERN.test(html)) return true;
  return false;
}

export type { ViewRenderSettings };
