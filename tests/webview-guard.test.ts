/** @vitest-environment jsdom */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  handleBeforeUnload,
  handleContextMenu,
  handleKeyDown,
  installWebviewGuard,
  isBrowserReloadOrHistoryShortcut,
  isEditableContextTarget,
} from "../src/webview-guard";

function contextMenuEvent(target: EventTarget): MouseEvent {
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(event, "target", { value: target });
  return event;
}

function keyEvent(init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    ...init,
  });
}

describe("webview context menu guard", () => {
  it("treats the Markdown textarea, inputs, and contenteditable roots as editable", () => {
    document.body.innerHTML = `
      <textarea class="editor-input"></textarea>
      <input type="text" />
      <div contenteditable="true"><span id="ce-child">note</span></div>
      <div contenteditable="false"><span id="ce-off">locked</span></div>
    `;

    expect(isEditableContextTarget(document.querySelector("textarea"))).toBe(true);
    expect(isEditableContextTarget(document.querySelector("input"))).toBe(true);
    expect(isEditableContextTarget(document.querySelector("#ce-child"))).toBe(true);
    expect(isEditableContextTarget(document.querySelector("#ce-off"))).toBe(false);
  });

  it("blocks the native menu on the map pane, toolbar, dialogs, and empty chrome", () => {
    document.body.innerHTML = `
      <header class="toolbar"><button type="button">Save</button></header>
      <svg class="map-svg"><g class="markmap-node"></g></svg>
      <dialog class="confirm"><p>Unsaved</p></dialog>
      <div class="shell"></div>
    `;

    for (const selector of [".map-svg", ".markmap-node", ".toolbar", "button", "dialog", ".shell"]) {
      const event = contextMenuEvent(document.querySelector(selector)!);
      handleContextMenu(event);
      expect(event.defaultPrevented, selector).toBe(true);
    }
  });

  it("leaves Cut/Copy/Paste available inside the Markdown editor textarea", () => {
    document.body.innerHTML = `<textarea class="editor-input"># knots</textarea>`;
    const event = contextMenuEvent(document.querySelector("textarea")!);
    handleContextMenu(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe("webview reload and history shortcut guard", () => {
  it("blocks F5, Ctrl/Cmd+R, hard reload, and Alt+Arrow history navigation", () => {
    const blocked: KeyboardEventInit[] = [
      { key: "F5" },
      { key: "r", ctrlKey: true },
      { key: "R", metaKey: true },
      { key: "r", ctrlKey: true, shiftKey: true },
      { key: "R", metaKey: true, shiftKey: true },
      { key: "ArrowLeft", altKey: true },
      { key: "ArrowRight", altKey: true },
    ];

    for (const init of blocked) {
      const event = keyEvent(init);
      expect(isBrowserReloadOrHistoryShortcut(event), JSON.stringify(init)).toBe(true);
      handleKeyDown(event);
      expect(event.defaultPrevented, JSON.stringify(init)).toBe(true);
    }
  });

  it("leaves app and editor shortcuts alone", () => {
    const allowed: KeyboardEventInit[] = [
      { key: "s", ctrlKey: true },
      { key: "s", metaKey: true },
      { key: "l", ctrlKey: true },
      { key: "z", ctrlKey: true },
      { key: "r" },
      { key: "ArrowLeft" },
    ];

    for (const init of allowed) {
      const event = keyEvent(init);
      expect(isBrowserReloadOrHistoryShortcut(event), JSON.stringify(init)).toBe(false);
      handleKeyDown(event);
      expect(event.defaultPrevented, JSON.stringify(init)).toBe(false);
    }
  });
});

describe("webview unsaved beforeunload guard", () => {
  it("blocks unload and sets returnValue when the buffer is dirty", () => {
    const event = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    let returnValue: unknown = "unset";
    Object.defineProperty(event, "returnValue", {
      configurable: true,
      get: () => returnValue,
      set: (value) => {
        returnValue = value;
      },
    });
    handleBeforeUnload(event, () => true);
    expect(event.defaultPrevented).toBe(true);
    expect(returnValue).toBe("");
  });

  it("does not block unload when the buffer is clean", () => {
    const event = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    let returnValue: unknown = "unset";
    Object.defineProperty(event, "returnValue", {
      configurable: true,
      get: () => returnValue,
      set: (value) => {
        returnValue = value;
      },
    });
    handleBeforeUnload(event, () => false);
    expect(event.defaultPrevented).toBe(false);
    expect(returnValue).toBe("unset");
  });
});

describe("webview guard install", () => {
  let uninstall: (() => void) | undefined;

  afterEach(() => {
    uninstall?.();
    uninstall = undefined;
    document.body.innerHTML = "";
  });

  it("installs contextmenu, keydown, and beforeunload listeners on the window", () => {
    let dirty = true;
    uninstall = installWebviewGuard({ isDirty: () => dirty });

    document.body.innerHTML = `<svg class="map-svg"></svg><textarea></textarea>`;
    const blockedMenu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    document.querySelector("svg")!.dispatchEvent(blockedMenu);
    expect(blockedMenu.defaultPrevented).toBe(true);

    const editorMenu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    document.querySelector("textarea")!.dispatchEvent(editorMenu);
    expect(editorMenu.defaultPrevented).toBe(false);

    const reload = keyEvent({ key: "F5" });
    window.dispatchEvent(reload);
    expect(reload.defaultPrevented).toBe(true);

    const save = keyEvent({ key: "s", ctrlKey: true });
    window.dispatchEvent(save);
    expect(save.defaultPrevented).toBe(false);

    const dirtyUnload = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(dirtyUnload);
    expect(dirtyUnload.defaultPrevented).toBe(true);

    dirty = false;
    const cleanUnload = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(cleanUnload);
    expect(cleanUnload.defaultPrevented).toBe(false);
  });
});

describe("webview guard wiring", () => {
  it("installs the guard from app startup and clears dirty on close-discard", () => {
    const app = readFileSync(join(process.cwd(), "src/app.ts"), "utf8");
    expect(app).toContain('from "./webview-guard"');
    expect(app).toContain("installWebviewGuard({");
    expect(app).toContain("isDirty: () => dirty");
    expect(app).toMatch(
      /await onCloseRequested\(async \(\) => \{\s*const decision = await confirmUnsaved\(\);\s*if \(decision === "cancel"\) return false;\s*if \(decision === "save"\) return saveCurrent\(\);\s*setDirty\(false\);\s*return true;\s*\}\);/,
    );
  });
});
