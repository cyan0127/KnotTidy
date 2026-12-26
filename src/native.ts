import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { AppSettings, ColorSchemePref, FilePayload, ImagePayload } from "./types";
import { DEFAULT_SETTINGS } from "./types";

/** Native Tauri window theme. `null` follows the OS theme. */
export type NativeWindowTheme = "light" | "dark" | null;

const WEB_SETTINGS_KEY = "knottidy.settings";

export function runningInTauri(): boolean {
  return isTauri();
}

export async function loadSettings(): Promise<AppSettings> {
  if (!runningInTauri()) {
    const raw = localStorage.getItem(WEB_SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  }
  return invoke<AppSettings>("get_settings");
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (!runningInTauri()) {
    localStorage.setItem(WEB_SETTINGS_KEY, JSON.stringify(settings));
    return;
  }
  await invoke("set_settings", { settings });
}

export async function detectLocale(): Promise<string> {
  if (!runningInTauri()) return navigator.language;
  return invoke<string>("detect_locale");
}

export async function pickOpenMarkdown(): Promise<string | null> {
  if (!runningInTauri()) return null;
  return invoke<string | null>("pick_open_markdown");
}

export async function pickSavePath(
  defaultName: string,
  filterName: string,
  extensions: string[],
): Promise<string | null> {
  if (!runningInTauri()) return defaultName;
  return invoke<string | null>("pick_save_path", {
    defaultName,
    filterName,
    extensions,
  });
}

export async function openMarkdownPath(path: string): Promise<FilePayload> {
  return invoke<FilePayload>("open_markdown_path", { path });
}

export async function saveMarkdown(path: string, content: string): Promise<FilePayload> {
  return invoke<FilePayload>("save_markdown", { path, content });
}

export async function readCurrentMarkdown(path: string): Promise<FilePayload> {
  return invoke<FilePayload>("read_current_markdown", { path });
}

export async function loadLocalImage(
  documentPath: string,
  relativePath: string,
): Promise<ImagePayload> {
  return invoke<ImagePayload>("load_local_image", {
    documentPath,
    relativePath,
  });
}

export async function writeExportFile(path: string, bytes: Uint8Array): Promise<void> {
  let binary = "";
  bytes.forEach((value) => {
    binary += String.fromCharCode(value);
  });
  await invoke("write_export_file", {
    path,
    contentsBase64: btoa(binary),
  });
}

export async function clearRecentFiles(): Promise<AppSettings> {
  if (!runningInTauri()) {
    const settings = await loadSettings();
    settings.recentFiles = [];
    await saveSettings(settings);
    return settings;
  }
  return invoke<AppSettings>("clear_recent_files");
}

export async function stopWatching(): Promise<void> {
  if (!runningInTauri()) return;
  await invoke("stop_watching");
}

export async function setWindowTitle(title: string): Promise<void> {
  document.title = title;
  if (!runningInTauri()) return;
  await getCurrentWindow().setTitle(title);
}

export function nativeWindowThemeForColorScheme(
  scheme: ColorSchemePref,
): NativeWindowTheme {
  if (scheme === "light" || scheme === "dark") return scheme;
  return null;
}

export async function setWindowTheme(scheme: ColorSchemePref): Promise<void> {
  if (!runningInTauri()) return;
  try {
    await getCurrentWindow().setTheme(nativeWindowThemeForColorScheme(scheme));
  } catch {
    // Title-bar theming is best-effort on unsupported platforms.
  }
}

export async function onFileChanged(
  handler: (payload: { path: string; content: string | null; hash: string | null }) => void,
): Promise<() => void> {
  if (!runningInTauri()) return () => undefined;
  return listen("file-changed", (event) => {
    handler(event.payload as { path: string; content: string | null; hash: string | null });
  });
}

export async function onDragDrop(
  handler: (paths: string[]) => void,
): Promise<() => void> {
  if (!runningInTauri()) return () => undefined;
  return getCurrentWindow().onDragDropEvent((event) => {
    if (event.payload.type === "drop") {
      handler(event.payload.paths);
    }
  });
}

export async function onCloseRequested(
  handler: () => Promise<boolean>,
): Promise<() => void> {
  if (!runningInTauri()) return () => undefined;
  return getCurrentWindow().onCloseRequested(async (event) => {
    const allow = await handler();
    if (!allow) event.preventDefault();
  });
}
