import { toPNG } from "@markmap/canvas";
import { parse } from "@markmap/parse";
import { remarkMath, mathContent } from "@markmap/plugin-math";
import {
  builtinLayouts,
  defaultContentPlugins,
  toSVGString,
} from "@markmap/render";
import { createToolbar, type Toolbar } from "@markmap/toolbar";
import { Markmap, resolveViewOptions } from "@markmap/view";
import { registerBranchColorIndex } from "./branch-colors";
import {
  prepareMarkdownForRender,
  layoutWrapWidth,
  resolveRenderConfig,
  resolvedScheme,
  type ViewRenderSettings,
} from "./render-pipeline";
import { knotTidyThemes } from "./themes";
import type { ColorSchemePref, LayoutName, ThemeName } from "./types";
import { resolvedColorScheme } from "./export-html";

export interface MindmapHandle {
  render(markdown: string, fit?: boolean): void;
  setTheme(theme: ThemeName): void;
  setLayout(layout: LayoutName): void;
  setColorScheme(scheme: ColorSchemePref): void;
  setMaxWidth(maxWidth: number): void;
  foldToLevel(level: number): void;
  fit(): void;
  exportSvg(): string;
  exportPng(scale: 1 | 2 | 3): Promise<Blob>;
  destroy(): void;
}

export function createMindmap(
  svg: SVGSVGElement,
  toolbarHost: HTMLElement,
  initial: ViewRenderSettings,
): MindmapHandle {
  let theme = initial.theme;
  let layout = initial.layout;
  let colorScheme = initial.colorScheme;
  let maxWidth = initial.maxWidth;
  let lastMarkdown = "";
  let toolbar: Toolbar | null = null;

  const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

  const currentConfig = (markdown = lastMarkdown) =>
    resolveRenderConfig(
      markdown,
      { theme, layout, colorScheme, maxWidth },
      systemDark(),
    );

  const viewOptions = (markdown = lastMarkdown) => {
    const config = currentConfig(markdown);
    const themes = knotTidyThemes(config.resolvedScheme);
    const { options } = resolveViewOptions(
      {
        zoom: true,
        pan: true,
        duration: 280,
        wrapWidth: layoutWrapWidth(config.maxWidth),
        plugins: [...defaultContentPlugins, mathContent],
      },
      {
        theme: config.theme,
        layout: config.layout,
        colorScheme: resolvedColorScheme(config.colorScheme),
        wrapWidth: layoutWrapWidth(config.maxWidth),
        color: [...config.palette],
        colorDepth: config.colorDepth,
      },
    );
    return {
      ...options,
      wrapWidth: layoutWrapWidth(config.maxWidth),
      theme: themes[config.theme],
      layout: builtinLayouts[config.layout],
    };
  };

  const mm = Markmap.create(svg, undefined, viewOptions());
  toolbar = createToolbar(mm, {
    items: ["zoom-in", "zoom-out", "fit", "expand-all", "fold-level"],
  });
  toolbarHost.replaceChildren(toolbar.element);

  const applyCursor = () => {
    svg.style.cursor = svg.dataset.panning === "true" ? "grabbing" : "grab";
  };

  svg.addEventListener("pointerdown", () => {
    svg.dataset.panning = "true";
    applyCursor();
  });
  window.addEventListener("pointerup", () => {
    svg.dataset.panning = "false";
    applyCursor();
  });
  svg.addEventListener("pointermove", (event) => {
    if (svg.dataset.panning === "true") {
      svg.style.cursor = "grabbing";
      return;
    }
    const target = mm.hitAt(...mm.layoutPoint(event.clientX, event.clientY));
    svg.style.cursor = target ? "pointer" : "grab";
  });
  applyCursor();

  const applyOptions = () => {
    mm.setOptions(viewOptions());
    mm.fit();
  };

  return {
    render(markdown: string, fit = false) {
      lastMarkdown = markdown;
      const prepared = prepareMarkdownForRender(markdown);
      const { root, frontmatter } = parse(prepared, { plugins: [remarkMath] });
      registerBranchColorIndex(root);
      const markmapFm =
        frontmatter && typeof frontmatter === "object"
          ? (frontmatter as { markmap?: unknown }).markmap
          : undefined;
      const config = currentConfig(markdown);
      const themes = knotTidyThemes(config.resolvedScheme);
      const { options } = resolveViewOptions(viewOptions(markdown), markmapFm);
      mm.setTree(root, {
        ...options,
        wrapWidth: layoutWrapWidth(config.maxWidth),
        theme: themes[config.theme],
        layout: builtinLayouts[config.layout],
        colorScheme: resolvedColorScheme(config.colorScheme),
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
    setMaxWidth(next) {
      maxWidth = next;
      if (lastMarkdown) this.render(lastMarkdown, false);
      else applyOptions();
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
      const scheme = resolvedScheme(colorScheme, systemDark());
      return toSVGString(mm.result, {
        background: true,
        colorScheme: scheme,
        padding: 24,
      });
    },
    async exportPng(scale) {
      if (!mm.result) throw new Error("map is not ready");
      const scheme = resolvedScheme(colorScheme, systemDark());
      return toPNG(mm.result, {
        scale,
        background: true,
        colorScheme: scheme,
        padding: 24,
      });
    },
    destroy() {
      toolbar?.destroy();
      mm.destroy();
    },
  };
}
