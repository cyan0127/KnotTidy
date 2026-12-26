import { createPage } from "@markmap/page";
import clientMath from "@markmap/page/client-math.js?raw";
import type { ColorSchemePref, LayoutName, ThemeName } from "./types";

export interface HtmlExportOptions {
  title: string;
  markdown: string;
  images: Record<string, string>;
  theme: ThemeName;
  layout: LayoutName;
  colorScheme: ColorSchemePref;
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
  options: Pick<HtmlExportOptions, "theme" | "layout" | "colorScheme">,
): string {
  const block = [
    "---",
    "markmap:",
    `  theme: ${options.theme}`,
    `  layout: ${options.layout}`,
    `  colorScheme: ${resolvedColorScheme(options.colorScheme)}`,
    "---",
    "",
  ].join("\n");

  if (markdown.startsWith("---")) {
    const end = markdown.indexOf("\n---", 3);
    if (end !== -1) {
      const rest = markdown.slice(end + 4).replace(/^\s*\n/, "");
      return `${block}${rest}`;
    }
  }
  return `${block}${markdown}`;
}

export function buildOfflineHtml(options: HtmlExportOptions): string {
  const markdown = applyExportFrontmatter(options.markdown, options);
  return createPage({
    title: options.title,
    data: {
      markdown,
      images: options.images,
      toolbar: true,
    },
    script: clientMath,
  });
}

export function htmlHasExternalNetworkAssets(html: string): boolean {
  if (CDN_PATTERN.test(html)) return true;
  if (REMOTE_ASSET_PATTERN.test(html)) return true;
  return false;
}
