import { describe, expect, it } from "vitest";
import {
  BRANCH_COLOR_DEPTH,
  DARK_BRANCH_PALETTE,
  DEFAULT_MAX_WIDTH,
  FONT_FALLBACK_STACK,
  LIGHT_BRANCH_PALETTE,
  MAX_WIDTH_SNAP_STOPS,
  fontStackHasNoRemoteSources,
  mergeExportFrontmatter,
  prepareMarkdownForRender,
  preserveOrderedListNumbering,
  resolveMaxWidth,
  resolveRenderConfig,
} from "../src/render-pipeline";
import { parse } from "@markmap/parse";
import {
  approximateMeasurer,
  builtinLayouts,
  defaultContentPlugins,
  renderTree,
} from "@markmap/render";
import {
  registerBranchColorIndex,
  topLevelBranchColors,
} from "../src/branch-colors";
import { createKnotTidyTheme } from "../src/themes";
import { CARD_NODE_PADDING, layoutWrapWidth } from "../src/render-pipeline";

const settings = {
  theme: "classic" as const,
  layout: "tree" as const,
  colorScheme: "light" as const,
  maxWidth: DEFAULT_MAX_WIDTH,
};

describe("maxWidth resolution", () => {
  it("defaults to 360 and exposes the snap stops", () => {
    expect(DEFAULT_MAX_WIDTH).toBe(360);
    expect([...MAX_WIDTH_SNAP_STOPS]).toEqual([240, 320, 400, 520, 0]);
    expect(resolveMaxWidth("# Hello")).toBe(360);
  });

  it("lets YAML frontmatter markmap.maxWidth override the global setting", () => {
    const markdown = ["---", "markmap:", "  maxWidth: 520", "---", "", "# Hello"].join("\n");
    expect(resolveMaxWidth(markdown, 240)).toBe(520);
    expect(resolveRenderConfig(markdown, { ...settings, maxWidth: 240 }).wrapWidth).toBe(520);
  });
});

describe("branch color inheritance", () => {
  it("locks Palette D-v2 and freezes descendant colors at the top-level branch", () => {
    const light = resolveRenderConfig("# Root\n\n## One\n## Two", settings);
    const dark = resolveRenderConfig("# Root\n\n## One\n## Two", {
      ...settings,
      colorScheme: "dark",
    });
    expect(light.palette).toEqual([...LIGHT_BRANCH_PALETTE]);
    expect(dark.palette).toEqual([...DARK_BRANCH_PALETTE]);
    expect(light.colorDepth).toBe(BRANCH_COLOR_DEPTH);

    const theme = createKnotTidyTheme("cards", "light");
    expect(theme.tokens["mm-branch-0"]).toBe("#005C7A");
    expect(theme.tokens["mm-bg"]).toBe("#F8F6F2");
    expect(theme.font.family).toBe(FONT_FALLBACK_STACK);
    const configured = theme.configure?.({ color: [...LIGHT_BRANCH_PALETTE], colorDepth: 2 });
    expect(configured?.tokens["mm-branch-7"]).toBe("#096754");
  });

  it("maps eight top-level branches to D-v2 colors in exact index order", () => {
    const markdown = [
      "# Palette order",
      "",
      "## 01 Capture",
      "- child of 01",
      "## 02 Shape",
      "- child of 02",
      "## 03 Local",
      "- child of 03",
      "## 04 Export",
      "- child of 04",
      "## 05 Read",
      "- child of 05",
      "## 06 Protect",
      "- child of 06",
      "## 07 Language",
      "- child of 07",
      "## 08 Review",
      "- child of 08",
    ].join("\n");
    const tree = parse(markdown).root;
    registerBranchColorIndex(tree);
    const lightColors = topLevelBranchColors(tree, LIGHT_BRANCH_PALETTE);
    const darkTree = parse(markdown).root;
    const darkColors = topLevelBranchColors(darkTree, DARK_BRANCH_PALETTE);
    expect(lightColors).toEqual([...LIGHT_BRANCH_PALETTE]);
    expect(darkColors).toEqual([...DARK_BRANCH_PALETTE]);
    expect(new Set(lightColors).size).toBe(8);
    for (let index = 1; index < lightColors.length; index += 1) {
      expect(lightColors[index]).not.toBe(lightColors[index - 1]);
    }

    const theme = createKnotTidyTheme("cards", "light");
    registerBranchColorIndex(tree);
    const result = renderTree(tree, {
      measurer: approximateMeasurer,
      theme,
      layout: builtinLayouts.tree,
      wrapWidth: layoutWrapWidth(DEFAULT_MAX_WIDTH),
      plugins: defaultContentPlugins,
    });
    const strokes = result.primitives
      .filter((primitive) => primitive.kind === "group")
      .flatMap((primitive) => (primitive.kind === "group" ? primitive.children : []))
      .filter((primitive) => primitive.kind === "rect" && primitive.stroke)
      .map((primitive) => (primitive.kind === "rect" ? primitive.stroke : ""));
    for (const [index, color] of LIGHT_BRANCH_PALETTE.entries()) {
      expect(strokes).toContain(`var(--mm-branch-${index})`);
      expect(theme.tokens[`mm-branch-${index}`]).toBe(color);
    }
    expect(theme.node.padding).toEqual([...CARD_NODE_PADDING]);
  });
});

describe("font fallback stack", () => {
  it("lists open-source CJK fonts before OS native sans and never loads remote fonts", () => {
    expect(FONT_FALLBACK_STACK.indexOf("Noto Sans CJK SC")).toBeLessThan(
      FONT_FALLBACK_STACK.indexOf("Microsoft YaHei UI"),
    );
    expect(FONT_FALLBACK_STACK.indexOf("Source Han Sans")).toBeLessThan(
      FONT_FALLBACK_STACK.indexOf("PingFang SC"),
    );
    expect(FONT_FALLBACK_STACK).toContain("sans-serif");
    expect(fontStackHasNoRemoteSources(FONT_FALLBACK_STACK)).toBe(true);
    expect(FONT_FALLBACK_STACK).not.toMatch(/https?:|url\(|@font-face/i);
  });
});

describe("ordered-list numbering", () => {
  it("preserves nested numbering without mutating the source Markdown", () => {
    const source = [
      "# Plan",
      "",
      "1. First task with a long sentence that should stay numbered",
      "2. Second task",
      "   1. Nested one",
      "   2. Nested two",
      "3. Third task",
      "",
    ].join("\n");
    const snapshot = source;
    const rendered = preserveOrderedListNumbering(source);
    expect(source).toBe(snapshot);
    expect(rendered).toContain("- 1\\. First task");
    expect(rendered).toContain("- 2\\. Second task");
    expect(rendered).toContain("- 1\\. Nested one");
    expect(rendered).toContain("- 2\\. Nested two");
    expect(rendered).toContain("- 3\\. Third task");
    expect(prepareMarkdownForRender(source)).toBe(rendered);
    const tree = parse(rendered).root;
    const labels: string[] = [];
    const walk = (node: { content?: Array<{ value?: string } | object>; children?: unknown[] }) => {
      const text = (node.content ?? [])
        .map((item) => ("value" in item && typeof item.value === "string" ? item.value : ""))
        .join("");
      if (text) labels.push(text);
      for (const child of node.children ?? []) {
        walk(child as { content?: Array<{ value?: string } | object>; children?: unknown[] });
      }
    };
    walk(tree);
    expect(labels.some((label) => label.startsWith("1. First task"))).toBe(true);
    expect(labels.some((label) => label.startsWith("2. Nested two"))).toBe(true);
  });

  it("renumbers repeated 1. markers independently at each nested level", () => {
    const source = ["1. Alpha", "1. Beta", "   1. Nested", "   1. Nested again"].join("\n");
    const rendered = preserveOrderedListNumbering(source);
    expect(rendered.split("\n")).toEqual([
      "- 1\\. Alpha",
      "- 2\\. Beta",
      "   - 1\\. Nested",
      "   - 2\\. Nested again",
    ]);
  });
});

describe("frontmatter merge", () => {
  it("keeps user fields when writing export view settings", () => {
    const source = ["---", "title: Notes", "owner: me", "---", "", "# Title", "1. One"].join("\n");
    const merged = mergeExportFrontmatter(source, settings);
    expect(merged).toContain("title: Notes");
    expect(merged).toContain("owner: me");
    expect(merged).toContain("maxWidth: 360");
    expect(merged).toContain("- 1\\. One");
    expect(source).toContain("1. One");
  });
});
