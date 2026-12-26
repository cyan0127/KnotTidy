import { toPNG } from "@markmap/canvas";
import { parse } from "@markmap/parse";
import { remarkMath, mathContent } from "@markmap/plugin-math";
import {
  builtinLayouts,
  builtinThemes,
  defaultContentPlugins,
  toSVGString,
} from "@markmap/render";
import { createToolbar, type Toolbar } from "@markmap/toolbar";
import { Markmap, resolveViewOptions } from "@markmap/view";
import type { ColorSchemePref, LayoutName, ThemeName } from "./types";
import { resolvedColorScheme } from "./export-html";

export interface MindmapHandle {
  render(markdown: string, fit?: boolean): void;
  setTheme(theme: ThemeName): void;
  setLayout(layout: LayoutName): void;
  setColorScheme(scheme: ColorSchemePref): void;
  foldToLevel(level: number): void;
  fit(): void;
  exportSvg(): string;
  exportPng(scale: 1 | 2 | 3): Promise<Blob>;
  destroy(): void;
}

export function createMindmap(
  svg: SVGSVGElement,
  toolbarHost: HTMLElement,
  initial: { theme: ThemeName; layout: LayoutName; colorScheme: ColorSchemePref },
): MindmapHandle {
  let theme = initial.theme;
  let layout = initial.layout;
  let colorScheme = initial.colorScheme;
  let toolbar: Toolbar | null = null;

  const viewOptions = () => {
    const { options } = resolveViewOptions(
      {
        zoom: true,
        pan: true,
        duration: 280,
        plugins: [...defaultContentPlugins, mathContent],
      },
      {
        theme,
        layout,
        colorScheme: resolvedColorScheme(colorScheme),
      },
    );
    return {
      ...options,
      theme: builtinThemes[theme],
      layout: builtinLayouts[layout],
    };
  };

  const mm = Markmap.create(svg, undefined, viewOptions());
  toolbar = createToolbar(mm, {
    items: ["zoom-in", "zoom-out", "fit", "expand-all", "fold-level"],
  });
  toolbarHost.replaceChildren(toolbar.element);

  const applyOptions = () => {
    mm.setOptions(viewOptions());
    mm.fit();
  };

  return {
    render(markdown: string, fit = false) {
      const { root, frontmatter } = parse(markdown, { plugins: [remarkMath] });
      const markmapFm =
        frontmatter && typeof frontmatter === "object"
          ? (frontmatter as { markmap?: unknown }).markmap
          : undefined;
      const { options } = resolveViewOptions(viewOptions(), markmapFm);
      mm.setTree(root, {
        ...options,
        theme: builtinThemes[theme],
        layout: builtinLayouts[layout],
        colorScheme: resolvedColorScheme(colorScheme),
        plugins: [...defaultContentPlugins, mathContent],
      });
      if (fit) mm.fit();
    },
    setTheme(next) {
      theme = next;
      applyOptions();
    },
    setLayout(next) {
      layout = next;
      applyOptions();
    },
    setColorScheme(next) {
      colorScheme = next;
      applyOptions();
    },
    foldToLevel(level: number) {
      mm.foldToLevel(level);
      mm.fit();
    },
    fit() {
      mm.fit();
    },
    exportSvg() {
      if (!mm.result) return "";
      const scheme = resolvedColorScheme(colorScheme);
      return toSVGString(mm.result, {
        background: true,
        colorScheme: scheme === "auto" ? "light" : scheme,
        padding: 24,
      });
    },
    async exportPng(scale) {
      if (!mm.result) throw new Error("map is not ready");
      const scheme = resolvedColorScheme(colorScheme);
      return toPNG(mm.result, {
        scale,
        background: true,
        colorScheme: scheme === "auto" ? "light" : scheme,
        padding: 24,
      });
    },
    destroy() {
      toolbar?.destroy();
      mm.destroy();
    },
  };
}
