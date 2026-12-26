import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOTS = ["src", "index.html", "src-tauri/tauri.conf.json"];
const FORBIDDEN = /jsdelivr|unpkg\.com|cdnjs|cdn\.jsdelivr|esm\.sh|googleapis\.com|gstatic\.com/i;

function walk(path: string, files: string[] = []): string[] {
  const stat = statSync(path);
  if (stat.isFile()) {
    files.push(path);
    return files;
  }
  for (const entry of readdirSync(path)) {
    walk(join(path, entry), files);
  }
  return files;
}

describe("offline asset policy", () => {
  it("keeps app source and config free of CDN hosts", () => {
    const files = ROOTS.flatMap((root) => walk(join(process.cwd(), root)));
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      const scanned = file.endsWith("export-html.ts")
        ? text.replace(/const CDN_PATTERN =[\s\S]*?;/, "")
        : text;
      expect(scanned, file).not.toMatch(FORBIDDEN);
    }
  });

  it("pins the production CSP required by the PRD", () => {
    const conf = readFileSync(join(process.cwd(), "src-tauri/tauri.conf.json"), "utf8");
    expect(conf).toContain(
      "default-src 'self'; connect-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self';",
    );
  });
});
