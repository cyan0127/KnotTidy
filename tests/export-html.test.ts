import { describe, expect, it } from "vitest";
import {
  applyExportFrontmatter,
  buildOfflineHtml,
  htmlHasExternalNetworkAssets,
} from "../src/export-html";
import { FONT_FALLBACK_STACK } from "../src/render-pipeline";

const exportOptions = {
  theme: "cards" as const,
  layout: "org-chart" as const,
  colorScheme: "dark" as const,
  maxWidth: 360,
};

describe("offline HTML export", () => {
  it("writes active theme, layout, and color scheme into frontmatter", () => {
    const markdown = applyExportFrontmatter("# Hello", exportOptions);
    expect(markdown).toContain("theme: cards");
    expect(markdown).toContain("layout: org-chart");
    expect(markdown).toContain("colorScheme: dark");
    expect(markdown).toContain("maxWidth: 360");
    expect(markdown).toContain("wrapWidth: 344");
    expect(markdown).toContain("colorDepth: 2");
  });

  it("preserves existing user YAML frontmatter fields while merging view settings", () => {
    const source = [
      "---",
      "title: Keep Me",
      "author: Local Writer",
      "markmap:",
      "  foldLevel: 2",
      "  theme: classic",
      "customFlag: true",
      "---",
      "",
      "# Hello",
      "",
    ].join("\n");
    const markdown = applyExportFrontmatter(source, exportOptions);
    expect(markdown).toContain("title: Keep Me");
    expect(markdown).toContain("author: Local Writer");
    expect(markdown).toContain("customFlag: true");
    expect(markdown).toContain("foldLevel: 2");
    expect(markdown).toContain("theme: cards");
    expect(markdown).not.toContain("theme: classic");
  });

  it("produces a single-file HTML document with zero CDN URLs", () => {
    const html = buildOfflineHtml({
      title: "Demo",
      markdown: "# Demo\n\n- One\n- Two\n\n$E=mc^2$",
      images: {
        "./local.png": "data:image/png;base64,aaa",
      },
      theme: "minimal",
      layout: "two-sided",
      colorScheme: "system",
      maxWidth: 360,
    });

    expect(html.toLowerCase()).toContain("<!doctype html>");
    expect(html).toContain("Demo");
    expect(html).toContain("data:image/png;base64,aaa");
    expect(html).toContain(FONT_FALLBACK_STACK);
    expect(htmlHasExternalNetworkAssets(html)).toBe(false);
    expect(html).not.toMatch(/jsdelivr|unpkg|cdnjs/i);
    expect(html).not.toMatch(/<script[^>]+src=["']https?:/i);
    expect(html).not.toMatch(/<link[^>]+href=["']https?:/i);
  });
});
