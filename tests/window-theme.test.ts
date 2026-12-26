import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const setTheme = vi.fn(async (_theme?: "light" | "dark" | null) => undefined);
const isTauri = vi.fn(() => false);

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
  isTauri: () => isTauri(),
}));

vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn(),
}));

vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({
    setTheme,
    setTitle: vi.fn(),
    onDragDropEvent: vi.fn(),
    onCloseRequested: vi.fn(),
  }),
}));

import {
  nativeWindowThemeForColorScheme,
  setWindowTheme,
} from "../src/native";

describe("native window theme mapping", () => {
  it("maps light, dark, and follow-system Color prefs to Tauri themes", () => {
    expect(nativeWindowThemeForColorScheme("light")).toBe("light");
    expect(nativeWindowThemeForColorScheme("dark")).toBe("dark");
    expect(nativeWindowThemeForColorScheme("system")).toBeNull();
  });
});

describe("native window theme synchronization", () => {
  beforeEach(() => {
    setTheme.mockReset();
    setTheme.mockResolvedValue(undefined);
    isTauri.mockReset();
    isTauri.mockReturnValue(false);
  });

  it("applies the mapped theme on startup and after Color changes", async () => {
    isTauri.mockReturnValue(true);

    await setWindowTheme("dark");
    await setWindowTheme("light");
    await setWindowTheme("system");

    expect(setTheme.mock.calls).toEqual([["dark"], ["light"], [null]]);
  });

  it("no-ops without throwing when the app is not running inside Tauri", async () => {
    isTauri.mockReturnValue(false);

    await expect(setWindowTheme("dark")).resolves.toBeUndefined();
    await expect(setWindowTheme("system")).resolves.toBeUndefined();
    expect(setTheme).not.toHaveBeenCalled();
  });

  it("swallows setTheme failures so callers do not see unhandled rejections", async () => {
    isTauri.mockReturnValue(true);
    setTheme.mockRejectedValueOnce(new Error("theme unsupported"));

    await expect(setWindowTheme("dark")).resolves.toBeUndefined();
  });
});

describe("window theme wiring", () => {
  it("syncs the native theme after saved prefs load and when Color changes", () => {
    const app = readFileSync(join(process.cwd(), "src/app.ts"), "utf8");
    expect(app).toContain("void setWindowTheme(settings.colorScheme)");
    expect(app).toContain("void setWindowTheme(scheme)");
    expect(app).toMatch(
      /data-setting="scheme"[\s\S]*?applyChromeTheme\(\);[\s\S]*?mindmap\.setColorScheme/,
    );
  });

  it("grants the Tauri 2 set-theme capability used by getCurrentWindow().setTheme", () => {
    const capabilities = readFileSync(
      join(process.cwd(), "src-tauri/capabilities/default.json"),
      "utf8",
    );
    expect(capabilities).toContain("core:window:allow-set-theme");
  });
});
