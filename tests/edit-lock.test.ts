import { describe, expect, it } from "vitest";
import {
  canCopySelection,
  canExport,
  canMutateDocument,
  canOverwriteSave,
  canPanZoomMap,
  canReloadExternalFile,
  createEditLock,
  isBlockedEditorKey,
  toggleEditLock,
} from "../src/edit-lock";

describe("edit lock", () => {
  it("defaults to unlocked and toggles in one step", () => {
    const unlocked = createEditLock();
    expect(unlocked.locked).toBe(false);
    expect(toggleEditLock(unlocked).locked).toBe(true);
  });

  it("blocks mutation and overwrite save while keeping copy, export, view, and reload", () => {
    const locked = createEditLock(true);
    expect(canMutateDocument(locked)).toBe(false);
    expect(canOverwriteSave(locked)).toBe(false);
    expect(canCopySelection(locked)).toBe(true);
    expect(canExport(locked)).toBe(true);
    expect(canPanZoomMap(locked)).toBe(true);
    expect(canReloadExternalFile(locked)).toBe(true);
    expect(isBlockedEditorKey(locked, { key: "a" })).toBe(true);
    expect(isBlockedEditorKey(locked, { key: "v", ctrlKey: true })).toBe(true);
    expect(isBlockedEditorKey(locked, { key: "z", metaKey: true })).toBe(true);
    expect(isBlockedEditorKey(locked, { key: "c", ctrlKey: true })).toBe(false);
    expect(isBlockedEditorKey(locked, { key: "ArrowLeft" })).toBe(false);
  });
});
