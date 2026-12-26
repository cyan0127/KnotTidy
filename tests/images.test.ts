import { describe, expect, it } from "vitest";
import {
  REMOTE_IMAGE_PLACEHOLDER,
  blockRemoteImages,
  collectImageUrls,
  containsRemoteImageUrl,
  isRemoteImageUrl,
  rewriteMarkdownImages,
} from "../src/images";

describe("remote image blocking", () => {
  it("detects http, https, and protocol-relative image URLs", () => {
    expect(isRemoteImageUrl("https://cdn.example/a.png")).toBe(true);
    expect(isRemoteImageUrl("http://example.com/a.png")).toBe(true);
    expect(isRemoteImageUrl("//cdn.example/a.png")).toBe(true);
    expect(isRemoteImageUrl("./assets/local.png")).toBe(false);
  });

  it("replaces remote Markdown and HTML images with a local placeholder", () => {
    const source = [
      "# Map",
      "![remote](https://evil.example/pixel.png)",
      '<img src="http://tracker.example/x.jpg" alt="x">',
      "![local](./assets/ok.png)",
    ].join("\n");

    const blocked = blockRemoteImages(source);
    expect(blocked).toContain(REMOTE_IMAGE_PLACEHOLDER);
    expect(blocked).not.toContain("https://evil.example/pixel.png");
    expect(blocked).not.toContain("http://tracker.example/x.jpg");
    expect(blocked).toContain("./assets/ok.png");
    expect(containsRemoteImageUrl(blocked)).toBe(false);
  });

  it("collects image URLs from Markdown", () => {
    const urls = collectImageUrls("![a](./a.png) ![b](https://x.test/b.png)");
    expect(urls).toEqual(["./a.png", "https://x.test/b.png"]);
  });

  it("rewrites only the requested URLs", () => {
    const next = rewriteMarkdownImages("![a](./a.png)", (url) =>
      url === "./a.png" ? "data:image/png;base64,aaa" : url,
    );
    expect(next).toContain("data:image/png;base64,aaa");
  });
});
