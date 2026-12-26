export interface WebviewGuardOptions {
  isDirty: () => boolean;
  target?: Window;
}

function elementFromEventTarget(target: EventTarget | null): Element | null {
  if (target instanceof Element) return target;
  if (target instanceof Node) return target.parentElement;
  return null;
}

function isContentEditableHost(element: Element): boolean {
  let current: Element | null = element;
  while (current) {
    if (current instanceof HTMLElement) {
      const attr = current.getAttribute("contenteditable");
      if (attr !== null) {
        const value = attr.toLowerCase();
        return value === "" || value === "true" || value === "plaintext-only";
      }
      if (current.isContentEditable) return true;
    }
    current = current.parentElement;
  }
  return false;
}

/** True when the native Cut/Copy/Paste menu should stay available. */
export function isEditableContextTarget(target: EventTarget | null): boolean {
  const element = elementFromEventTarget(target);
  if (!element) return false;
  if (element.closest("textarea, input")) return true;
  return isContentEditableHost(element);
}

export function isBrowserReloadOrHistoryShortcut(event: KeyboardEvent): boolean {
  if (event.key === "F5" || event.code === "F5") return true;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "r") {
    return true;
  }
  return event.altKey && (event.key === "ArrowLeft" || event.key === "ArrowRight");
}

export function handleContextMenu(event: Event): void {
  if (isEditableContextTarget(event.target)) return;
  event.preventDefault();
}

export function handleKeyDown(event: KeyboardEvent): void {
  if (!isBrowserReloadOrHistoryShortcut(event)) return;
  event.preventDefault();
}

export function handleBeforeUnload(
  event: BeforeUnloadEvent,
  isDirty: () => boolean,
): void {
  if (!isDirty()) return;
  event.preventDefault();
  event.returnValue = "";
}

/**
 * Block WebView2 browser chrome that can reload the document and drop unsaved
 * editor content: the native context menu outside editable fields, reload /
 * history shortcuts, and accidental unload while the buffer is dirty.
 */
export function installWebviewGuard(options: WebviewGuardOptions): () => void {
  const target = options.target ?? window;

  const onContextMenu = (event: Event) => {
    handleContextMenu(event);
  };
  const onKeyDown = (event: Event) => {
    handleKeyDown(event as KeyboardEvent);
  };
  const onBeforeUnload = (event: Event) => {
    handleBeforeUnload(event as BeforeUnloadEvent, options.isDirty);
  };

  target.addEventListener("contextmenu", onContextMenu, true);
  target.addEventListener("keydown", onKeyDown, true);
  target.addEventListener("beforeunload", onBeforeUnload);

  return () => {
    target.removeEventListener("contextmenu", onContextMenu, true);
    target.removeEventListener("keydown", onKeyDown, true);
    target.removeEventListener("beforeunload", onBeforeUnload);
  };
}
