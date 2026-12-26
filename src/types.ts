export type Language = "en" | "zh-CN" | "zh-TW" | "ja" | "ko" | "es";
export type ThemeName = "classic" | "cards" | "minimal";
export type LayoutName = "tree" | "two-sided" | "org-chart";
export type ColorSchemePref = "light" | "dark" | "system";
export type ViewMode = "editor" | "split" | "map";

export interface AppSettings {
  language: Language | null;
  theme: ThemeName;
  colorScheme: ColorSchemePref;
  layout: LayoutName;
  viewMode: ViewMode;
  splitRatio: number;
  recentFiles: string[];
  maxWidth: number;
}

export interface FilePayload {
  path: string;
  content: string;
  hash: string;
}

export interface ImagePayload {
  mime: string;
  dataUrl: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: null,
  theme: "classic",
  colorScheme: "system",
  layout: "tree",
  viewMode: "split",
  splitRatio: 0.42,
  recentFiles: [],
  maxWidth: 360,
};

export const DEFAULT_MARKDOWN = `# KnotTidy

## Capture
- Rough notes
- Nested lists

## Shape
- Headings become branches
- Lists become leaves

## Share
- Offline HTML
- SVG and PNG
`;
