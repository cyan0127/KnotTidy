import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const FONT_FILE = /\.(woff2?|ttf|otf|eot)$/i;

function walk(path: string, files: string[] = []): string[] {
  const stat = statSync(path);
  if (stat.isFile()) {
    files.push(path);
    return files;
  }
  for (const entry of readdirSync(path)) {
    if (entry === "node_modules" || entry === "target" || entry === "dist") continue;
    walk(join(path, entry), files);
  }
  return files;
}

describe("zero-bundled fonts", () => {
  it("does not ship font binaries in app sources", () => {
    const files = ["src", "public", "src-tauri", "index.html"].flatMap((root) =>
      walk(join(process.cwd(), root)),
    );
    expect(files.filter((file) => FONT_FILE.test(file))).toEqual([]);
  });
});
