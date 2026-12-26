import { describe, expect, it } from "vitest";
import {
  applyExportFrontmatter,
  buildOfflineHtml,
  htmlHasExternalNetworkAssets,
} from "../src/export-html";

describe("offline HTML export", () => {
  it("writes active theme, layout, and color scheme into frontmatter", () => {
    const markdown = applyExportFrontmatter("# Hello", {
      theme: "cards",
      layout: "org-chart",
      colorScheme: "dark",
    });
    expect(markdown).toContain("theme: cards");
    expect(markdown).toContain("layout: org-chart");
    expect(markdown).toContain("colorScheme: dark");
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
    });

    expect(html.toLowerCase()).toContain("<!doctype html>");
    expect(html).toContain("Demo");
    expect(html).toContain("data:image/png;base64,aaa");
    expect(htmlHasExternalNetworkAssets(html)).toBe(false);
    expect(html).not.toMatch(/jsdelivr|unpkg|cdnjs/i);
    expect(html).not.toMatch(/<script[^>]+src=["']https?:/i);
    expect(html).not.toMatch(/<link[^>]+href=["']https?:/i);
  });
});
