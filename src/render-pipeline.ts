import type { ColorSchemePref, LayoutName, ThemeName } from "./types";

export const DEFAULT_MAX_WIDTH = 360;
export const MAX_WIDTH_SNAP_STOPS = [240, 320, 400, 520, 0] as const;
export const BRANCH_COLOR_DEPTH = 2;
export const EDGE_OPACITY = 0.65;
export const CARD_NODE_PADDING: [number, number, number, number] = [8, 18, 8, 18];
export const WRAP_WIDTH_BUFFER = 16;

export const LIGHT_BRANCH_PALETTE = [
  "#005C7A",
  "#924F26",
  "#32662D",
  "#76376E",
  "#7F610D",
  "#3B498E",
  "#923A38",
  "#096754",
] as const;

export const DARK_BRANCH_PALETTE = [
  "#7CC7E4",
  "#DC9974",
  "#99CE92",
  "#D292C8",
  "#E0C07B",
  "#94A7ED",
  "#EC9690",
  "#84D3BD",
] as const;

export const LIGHT_SURFACES = {
  canvas: "#F8F6F2",
  pane: "#FAF8F5",
  node: "#FFFDF9",
  text: "#22201D",
  muted: "#6E6A63",
  line: "#E5E0D6",
} as const;

export const DARK_SURFACES = {
  canvas: "#181715",
  pane: "#1E1D1A",
  node: "#21201D",
  text: "#E6E3DC",
  muted: "#9C978E",
  line: "#302E2A",
} as const;

/** Open-source CJK/Latin sans first, then OS native sans. Never loads remote fonts. */
export const FONT_FALLBACK_STACK = [
  '"Noto Sans CJK SC"',
  '"Noto Sans CJK TC"',
  '"Noto Sans CJK JP"',
  '"Noto Sans CJK KR"',
  '"Source Han Sans SC"',
  '"Source Han Sans"',
  '"Microsoft YaHei UI"',
  '"Microsoft JhengHei UI"',
  '"Yu Gothic UI"',
  '"Malgun Gothic"',
  '"Segoe UI"',
  '"PingFang SC"',
  '"PingFang TC"',
  '"Hiragino Sans"',
  '"Apple SD Gothic Neo"',
  "-apple-system",
  "sans-serif",
].join(", ");

export const MARKMAP_SYSTEM_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';

export type ResolvedScheme = "light" | "dark";

export interface ViewRenderSettings {
  theme: ThemeName;
  layout: LayoutName;
  colorScheme: ColorSchemePref;
  maxWidth: number;
}

export interface ResolvedRenderConfig {
  theme: ThemeName;
  layout: LayoutName;
  colorScheme: ColorSchemePref;
  resolvedScheme: ResolvedScheme;
  maxWidth: number;
  wrapWidth: number;
  palette: readonly string[];
  surfaces: typeof LIGHT_SURFACES | typeof DARK_SURFACES;
  fontFamily: string;
  colorDepth: number;
}

export interface FrontmatterParts {
  raw: string | null;
  body: string;
  data: Record<string, unknown>;
}

const ORDERED_ITEM = /^(\s*)(\d+)([.)])([ \t]+)(.*)$/;
const UNORDERED_ITEM = /^(\s*)([-*+])([ \t]+)(.*)$/;
const FENCE = /^(\s*)(```+|~~~+)/;

export function isSnapMaxWidth(value: number): boolean {
  return (MAX_WIDTH_SNAP_STOPS as readonly number[]).includes(value);
}

export function nearestSnapMaxWidth(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MAX_WIDTH;
  if (value <= 0) return 0;
  let best: number = MAX_WIDTH_SNAP_STOPS[0];
  let bestDelta = Math.abs(value - best);
  for (const stop of MAX_WIDTH_SNAP_STOPS) {
    if (stop === 0) continue;
    const delta = Math.abs(value - stop);
    if (delta < bestDelta) {
      best = stop;
      bestDelta = delta;
    }
  }
  return best;
}

export function layoutWrapWidth(maxWidth: number): number {
  if (maxWidth <= 0) return 0;
  return Math.max(1, maxWidth - WRAP_WIDTH_BUFFER);
}

export function normalizeMaxWidth(value: unknown, fallback = DEFAULT_MAX_WIDTH): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.round(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 0) return Math.round(parsed);
  }
  return fallback;
}

export function resolvedScheme(
  pref: ColorSchemePref,
  systemDark = false,
): ResolvedScheme {
  if (pref === "dark") return "dark";
  if (pref === "light") return "light";
  return systemDark ? "dark" : "light";
}

export function branchPalette(scheme: ResolvedScheme): readonly string[] {
  return scheme === "dark" ? DARK_BRANCH_PALETTE : LIGHT_BRANCH_PALETTE;
}

export function surfacesFor(scheme: ResolvedScheme) {
  return scheme === "dark" ? DARK_SURFACES : LIGHT_SURFACES;
}

export function splitFrontmatter(markdown: string): FrontmatterParts {
  if (!markdown.startsWith("---")) {
    return { raw: null, body: markdown, data: {} };
  }
  const end = markdown.indexOf("\n---", 3);
  if (end === -1) {
    return { raw: null, body: markdown, data: {} };
  }
  const raw = markdown.slice(0, end + 4);
  const body = markdown.slice(end + 4).replace(/^\r?\n/, "");
  return { raw, body, data: parseSimpleYaml(markdown.slice(3, end)) };
}

function parseSimpleYaml(source: string): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  const lines = source.replace(/^\r?\n/, "").split(/\r?\n/);
  let currentMap: Record<string, unknown> | null = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const nested = line.match(/^([ \t]+)([^:#]+):\s*(.*)$/);
    if (nested && currentMap) {
      currentMap[nested[2].trim()] = parseYamlScalar(nested[3]);
      continue;
    }
    const top = line.match(/^([^:#]+):\s*(.*)$/);
    if (!top) continue;
    const key = top[1].trim();
    const value = top[2];
    if (value === "") {
      currentMap = {};
      data[key] = currentMap;
    } else {
      currentMap = null;
      data[key] = parseYamlScalar(value);
    }
  }
  return data;
}

function parseYamlScalar(value: string): unknown {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((item) => parseYamlScalar(item))
      .filter((item) => item !== "");
  }
  return trimmed;
}

export function readMarkmapFrontmatter(markdown: string): Record<string, unknown> {
  const { data } = splitFrontmatter(markdown);
  const markmap = data.markmap;
  if (markmap && typeof markmap === "object" && !Array.isArray(markmap)) {
    return markmap as Record<string, unknown>;
  }
  return {};
}

export function resolveMaxWidth(
  markdown: string,
  globalMaxWidth: unknown = DEFAULT_MAX_WIDTH,
): number {
  const markmap = readMarkmapFrontmatter(markdown);
  if (markmap.maxWidth != null) return normalizeMaxWidth(markmap.maxWidth);
  if (markmap.wrapWidth != null) return normalizeMaxWidth(markmap.wrapWidth);
  return normalizeMaxWidth(globalMaxWidth);
}

export function resolveRenderConfig(
  markdown: string,
  settings: ViewRenderSettings,
  systemDark = false,
): ResolvedRenderConfig {
  const markmap = readMarkmapFrontmatter(markdown);
  const theme = isThemeName(markmap.theme) ? markmap.theme : settings.theme;
  const layout = isLayoutName(markmap.layout) ? markmap.layout : settings.layout;
  const colorScheme = isColorScheme(markmap.colorScheme)
    ? markmap.colorScheme === "auto"
      ? "system"
      : markmap.colorScheme
    : settings.colorScheme;
  const scheme = resolvedScheme(colorScheme, systemDark);
  const maxWidth = resolveMaxWidth(markdown, settings.maxWidth);
  return {
    theme,
    layout,
    colorScheme,
    resolvedScheme: scheme,
    maxWidth,
    wrapWidth: maxWidth,
    palette: branchPalette(scheme),
    surfaces: surfacesFor(scheme),
    fontFamily: FONT_FALLBACK_STACK,
    colorDepth: BRANCH_COLOR_DEPTH,
  };
}

function isThemeName(value: unknown): value is ThemeName {
  return value === "classic" || value === "cards" || value === "minimal";
}

function isLayoutName(value: unknown): value is LayoutName {
  return value === "tree" || value === "two-sided" || value === "org-chart";
}

function isColorScheme(value: unknown): value is ColorSchemePref | "auto" {
  return value === "light" || value === "dark" || value === "system" || value === "auto";
}

/**
 * Copy ordered-list markers into item text so Markmap keeps `1.`, `2.`, `3.`.
 * Nested ordered lists keep independent counters. The source string is not mutated.
 */
export function preserveOrderedListNumbering(markdown: string): string {
  const { raw, body } = splitFrontmatter(markdown);
  const rewritten = rewriteOrderedLists(body);
  if (!raw) return rewritten;
  return `${raw}\n${rewritten}`;
}

function rewriteOrderedLists(markdown: string): string {
  const lines = markdown.split("\n");
  const counters: Array<{ indent: number; next: number }> = [];
  let fence: string | null = null;

  const nextLines = lines.map((line) => {
    const fenceMatch = line.match(FENCE);
    if (fenceMatch) {
      const marker = fenceMatch[2][0] === "`" ? "```" : "~~~";
      if (!fence) fence = marker;
      else if (line.trim().startsWith(fence)) fence = null;
      return line;
    }
    if (fence) return line;

    const ordered = line.match(ORDERED_ITEM);
    if (ordered) {
      const indent = ordered[1].length;
      const start = Number(ordered[2]);
      while (counters.length && counters[counters.length - 1].indent > indent) {
        counters.pop();
      }
      const current = counters[counters.length - 1];
      let number = start;
      if (current && current.indent === indent) {
        number = current.next;
        current.next += 1;
      } else {
        counters.push({ indent, next: start + 1 });
      }
      // Escape the dot so CommonMark does not treat "1." as a nested ordered list.
      return `${ordered[1]}- ${number}\\. ${ordered[5]}`;
    }

    const unordered = line.match(UNORDERED_ITEM);
    if (unordered) {
      const indent = unordered[1].length;
      while (counters.length && counters[counters.length - 1].indent >= indent) {
        counters.pop();
      }
      return line;
    }

    if (line.trim() === "") return line;
    const indent = line.match(/^\s*/)?.[0].length ?? 0;
    if (indent === 0) counters.length = 0;
    return line;
  });

  return nextLines.join("\n");
}

/** Rendering copy: numbering preserved, source Markdown left untouched. */
export function prepareMarkdownForRender(markdown: string): string {
  return preserveOrderedListNumbering(markdown);
}

export function yamlScalar(value: string | number | boolean): string {
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (/^[:#{}[\],&*?|<>=!%@`]/.test(value) || value.includes(": ")) {
    return JSON.stringify(value);
  }
  return value;
}

export function mergeExportFrontmatter(
  markdown: string,
  settings: ViewRenderSettings,
  systemDark = false,
): string {
  const maxWidth = resolveMaxWidth(markdown, settings.maxWidth);
  const scheme = resolvedScheme(settings.colorScheme, systemDark);
  const patch: Record<string, string | number> = {
    theme: settings.theme,
    layout: settings.layout,
    colorScheme: settings.colorScheme === "system" ? "auto" : settings.colorScheme,
    maxWidth,
    wrapWidth: layoutWrapWidth(maxWidth),
    colorDepth: BRANCH_COLOR_DEPTH,
  };
  const prepared = prepareMarkdownForRender(markdown);
  return upsertMarkmapFrontmatter(prepared, patch, branchPalette(scheme));
}

function upsertMarkmapFrontmatter(
  markdown: string,
  patch: Record<string, string | number>,
  palette: readonly string[],
): string {
  const colorYaml = palette.map((color) => `    - "${color}"`).join("\n");
  const patchLines = [
    ...Object.entries(patch).map(([key, value]) => `  ${key}: ${yamlScalar(value)}`),
    "  color:",
    colorYaml,
  ];

  if (!markdown.startsWith("---")) {
    return ["---", "markmap:", ...patchLines, "---", "", markdown].join("\n");
  }

  const end = markdown.indexOf("\n---", 3);
  if (end === -1) {
    return ["---", "markmap:", ...patchLines, "---", "", markdown].join("\n");
  }

  const frontmatter = markdown.slice(4, end).replace(/^\r?\n/, "");
  const body = markdown.slice(end + 4).replace(/^\s*\n/, "");
  const merged = mergeMarkmapBlock(frontmatter, patchLines);
  return `---\n${merged}\n---\n${body}`;
}

function mergeMarkmapBlock(frontmatter: string, patchLines: string[]): string {
  const lines = frontmatter.split(/\r?\n/);
  const start = lines.findIndex((line) => /^markmap:\s*$/.test(line) || /^markmap:\s+\S/.test(line));
  if (start === -1) {
    const trimmed = frontmatter.replace(/\s+$/, "");
    return `${trimmed}${trimmed ? "\n" : ""}markmap:\n${patchLines.join("\n")}`;
  }

  if (/^markmap:\s+\S/.test(lines[start])) {
    lines[start] = "markmap:";
  }

  let end = start + 1;
  while (end < lines.length && (lines[end].startsWith("  ") || lines[end].trim() === "")) {
    end += 1;
  }

  const existing = lines.slice(start + 1, end);
  const kept: string[] = [];
  const skipKeys = new Set([
    "theme",
    "layout",
    "colorScheme",
    "maxWidth",
    "wrapWidth",
    "colorDepth",
    "color",
  ]);
  let skippingColorList = false;
  for (const line of existing) {
    const keyMatch = line.match(/^ {2}([A-Za-z0-9_-]+):/);
    if (keyMatch) {
      skippingColorList = keyMatch[1] === "color";
      if (skipKeys.has(keyMatch[1])) continue;
      kept.push(line);
      continue;
    }
    if (skippingColorList && /^\s+-\s+/.test(line)) continue;
    skippingColorList = false;
    if (line.trim() !== "") kept.push(line);
  }

  const nextBlock = ["markmap:", ...kept, ...patchLines];
  return [...lines.slice(0, start), ...nextBlock, ...lines.slice(end)].join("\n").replace(/\n+$/, "");
}

export function fontStackHasNoRemoteSources(stack: string): boolean {
  return !/https?:|url\(|@import|@font-face/i.test(stack);
}

export function offlineHtmlChrome(config: ResolvedRenderConfig): string {
  const { surfaces, fontFamily, palette } = config;
  const branchVars = palette
    .map((color, index) => `--mm-branch-${index}: ${color};`)
    .join(" ");
  return `
html, body, markmap-view {
  background: ${surfaces.canvas};
  color: ${surfaces.text};
  font-family: ${fontFamily};
}
markmap-view {
  --mm-bg: ${surfaces.canvas};
  --mm-text: ${surfaces.text};
  --mm-card-bg: ${surfaces.node};
  --mm-toggle-bg: ${surfaces.node};
  ${branchVars}
}
`.trim();
}
