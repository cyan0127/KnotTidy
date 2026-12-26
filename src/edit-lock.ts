export interface EditLockState {
  locked: boolean;
}

export function createEditLock(initial = false): EditLockState {
  return { locked: initial };
}

export function toggleEditLock(state: EditLockState): EditLockState {
  return { locked: !state.locked };
}

export function canMutateDocument(state: EditLockState): boolean {
  return !state.locked;
}

export function canOverwriteSave(state: EditLockState): boolean {
  return !state.locked;
}

export function canCopySelection(_state: EditLockState): boolean {
  return true;
}

export function canExport(_state: EditLockState): boolean {
  return true;
}

export function canPanZoomMap(_state: EditLockState): boolean {
  return true;
}

export function canReloadExternalFile(_state: EditLockState): boolean {
  return true;
}

export function isBlockedEditorKey(
  state: EditLockState,
  event: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean },
): boolean {
  if (!state.locked) return false;
  const mod = Boolean(event.ctrlKey || event.metaKey);
  const key = event.key.toLowerCase();
  if (mod && (key === "c" || key === "a" || key === "l")) return false;
  if (key === "shift" || key === "control" || key === "meta" || key === "alt") return false;
  if (
    key === "arrowleft" ||
    key === "arrowright" ||
    key === "arrowup" ||
    key === "arrowdown" ||
    key === "home" ||
    key === "end" ||
    key === "pageup" ||
    key === "pagedown" ||
    key === "escape" ||
    key === "tab"
  ) {
    return false;
  }
  if (mod && (key === "z" || key === "y" || key === "x" || key === "v")) return true;
  if (key === "backspace" || key === "delete" || key === "enter") return true;
  if (!mod && event.key.length === 1) return true;
  if (mod && key.length === 1) return true;
  return false;
}
