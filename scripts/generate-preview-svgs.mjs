import { createServer } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const server = await createServer({
  root,
  server: { middlewareMode: true },
  appType: "custom",
});

try {
  const { parse } = await server.ssrLoadModule("@markmap/parse");
  const render = await server.ssrLoadModule("@markmap/render");
  const pipeline = await server.ssrLoadModule("/src/render-pipeline.ts");
  const themes = await server.ssrLoadModule("/src/themes.ts");
  const branchColors = await server.ssrLoadModule("/src/branch-colors.ts");

  const fixture = readFileSync(join(root, "docs/assets/preview-demo.md"), "utf8");
  const outDir = join(root, "docs/assets");
  mkdirSync(outDir, { recursive: true });

  const sanitizeSvg = (svg) =>
    svg
      .replace(/\s+xmlns:xlink="[^"]*"/g, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "");

  async function renderPreview(scheme) {
    const settings = {
      theme: "cards",
      layout: "tree",
      colorScheme: scheme,
      maxWidth: 360,
    };
    const config = pipeline.resolveRenderConfig(fixture, settings, scheme === "dark");
    const prepared = pipeline.prepareMarkdownForRender(fixture);
    const { root: tree } = parse(prepared);
    branchColors.registerBranchColorIndex(tree);
    const theme = themes.createKnotTidyTheme("cards", scheme);
    const measurer = {
      measure(text, font) {
        return render.approximateMeasurer.measure(text, font) * 1.08;
      },
    };
    const result = await render.renderTreeAsync(tree, {
      measurer,
      theme,
      layout: render.builtinLayouts.tree,
      wrapWidth: pipeline.layoutWrapWidth(config.maxWidth),
      plugins: render.defaultContentPlugins,
    });
    let svg = render.toSVGString(result, {
      background: true,
      colorScheme: scheme,
      padding: 28,
    });
    svg = sanitizeSvg(svg);
    if (!svg.includes("viewBox=")) {
      throw new Error("preview SVG is missing viewBox");
    }
    const withoutNamespace = svg.replaceAll("http://www.w3.org/2000/svg", "");
    if (/https?:\/\/|jsdelivr|unpkg|cdnjs|googleapis|gstatic/i.test(withoutNamespace)) {
      throw new Error("preview SVG contains an external URL");
    }
    if (!svg.includes("Noto Sans CJK SC")) {
      svg = svg.replace(/font-family:[^;"]+/g, `font-family:${pipeline.FONT_FALLBACK_STACK}`);
    }
    return svg;
  }

  function paletteCard() {
    const rows = pipeline.LIGHT_BRANCH_PALETTE.map((light, index) => {
      const dark = pipeline.DARK_BRANCH_PALETTE[index];
      const y = 56 + index * 36;
      const label = String(index + 1).padStart(2, "0");
      return `
    <rect x="24" y="${y}" width="168" height="28" rx="6" fill="${light}"/>
    <rect x="204" y="${y}" width="168" height="28" rx="6" fill="${dark}"/>
    <text x="388" y="${y + 19}" fill="${pipeline.LIGHT_SURFACES.text}" font-size="13">${label}  ${light}  /  ${dark}</text>`;
    }).join("");

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-labelledby="title desc">
  <title id="title">KnotTidy Palette D-v2</title>
  <desc id="desc">Quiet Clarity ordered-recognition branch colors for light and dark surfaces.</desc>
  <rect width="640" height="360" fill="${pipeline.LIGHT_SURFACES.canvas}"/>
  <text x="24" y="32" fill="${pipeline.LIGHT_SURFACES.text}" font-family='${pipeline.FONT_FALLBACK_STACK}' font-size="18" font-weight="650">Palette D-v2 · Quiet Clarity</text>
  <g font-family='${pipeline.FONT_FALLBACK_STACK}'>
    ${rows}
  </g>
</svg>
`;
  }

  writeFileSync(join(outDir, "preview-light.svg"), await renderPreview("light"));
  writeFileSync(join(outDir, "preview-dark.svg"), await renderPreview("dark"));
  writeFileSync(join(outDir, "palette-d-v2.svg"), paletteCard());
  console.log("wrote docs/assets/preview-light.svg");
  console.log("wrote docs/assets/preview-dark.svg");
  console.log("wrote docs/assets/palette-d-v2.svg");
} finally {
  await server.close();
}
