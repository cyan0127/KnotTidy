import { describe, expect, it } from "vitest";
import { SelfWriteGuard } from "../src/watch-guard";

describe("self-write watcher guard", () => {
  it("ignores disk content that matches KnotTidy's own save", () => {
    const guard = new SelfWriteGuard();
    guard.recordWrite("# saved locally\n");
    expect(guard.shouldIgnore("# saved locally\n")).toBe(true);
  });

  it("does not ignore a genuine external edit", () => {
    const guard = new SelfWriteGuard();
    guard.recordWrite("# saved locally\n");
    expect(guard.shouldIgnore("# changed elsewhere\n")).toBe(false);
  });

  it("ignores a missing file only inside the short self-write window", () => {
    const guard = new SelfWriteGuard(1500);
    const now = 1_000_000;
    guard.recordWrite("pending", now);
    expect(guard.shouldIgnore(null, now + 200)).toBe(true);
    expect(guard.shouldIgnore(null, now + 2000)).toBe(false);
  });
});
