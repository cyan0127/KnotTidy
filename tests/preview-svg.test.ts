import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ASSETS = [
  "docs/assets/preview-light.svg",
  "docs/assets/preview-dark.svg",
  "docs/assets/palette-d-v2.svg",
];

describe("documentation preview SVGs", () => {
  it("ships self-contained scalable previews with no external links", () => {
    for (const relative of ASSETS) {
      const svg = readFileSync(join(process.cwd(), relative), "utf8");
      expect(svg).toContain("<svg");
      expect(svg).toContain("viewBox=");
      const withoutNamespace = svg.replaceAll("http://www.w3.org/2000/svg", "");
      expect(withoutNamespace).not.toMatch(/https?:\/\//i);
      expect(svg).not.toMatch(/jsdelivr|unpkg|cdnjs|googleapis|gstatic\.com/i);
    }
  });

  it("shows locked surfaces, D-v2 colors, wrapping, numbering, and the font stack", () => {
    const light = readFileSync(join(process.cwd(), "docs/assets/preview-light.svg"), "utf8");
    const dark = readFileSync(join(process.cwd(), "docs/assets/preview-dark.svg"), "utf8");
    expect(light).toContain("#F8F6F2");
    expect(light).toContain("#005C7A");
    expect(light).toContain("#924F26");
    expect(light).toContain("#76376E");
    expect(light).toContain("#096754");
    expect(dark).toContain("#181715");
    expect(dark).toContain("#7CC7E4");
    expect(dark).toContain("#DC9974");
    expect(dark).toContain("#D292C8");
    expect(dark).toContain("#84D3BD");
    expect(light).toContain("1. 把一段足够长的中英混合句子放进节点");
    expect(light).toContain("1. 嵌套步骤一 Nested step one stays");
    expect(light).toContain("numbered.");
    expect(light).toContain('transform="matrix(1 0 0 1 18 8)"');
    expect(light).toContain("Noto Sans CJK SC");
    expect(light).toContain("opacity=\"0.65\"");
    const headingColors = [
      ["01 采集 Capture", "0"],
      ["02 整理 Shape", "1"],
      ["03 本地 Local", "2"],
      ["04 导出 Export", "3"],
      ["05 阅读 Read", "4"],
      ["06 保护 Protect", "5"],
      ["07 语言 Language", "6"],
      ["08 校对 Review", "7"],
    ] as const;
    for (const [label, index] of headingColors) {
      const at = light.indexOf(label);
      expect(at).toBeGreaterThan(-1);
      const card = light.slice(Math.max(0, at - 900), at);
      expect(card).toContain(`stroke:var(--mm-branch-${index})`);
    }
  });
});
