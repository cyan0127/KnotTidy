import { createEditor } from "./editor";
import {
  applyExportFrontmatter,
  buildOfflineHtml,
} from "./export-html";
import {
  canOverwriteSave,
  createEditLock,
  toggleEditLock,
} from "./edit-lock";
import { detectLanguage, languageLabel, LOCALES, t, type MessageKey } from "./i18n";
import {
  DEFAULT_MAX_WIDTH,
  MAX_WIDTH_SNAP_STOPS,
  normalizeMaxWidth,
} from "./render-pipeline";
import {
  MISSING_IMAGE_PLACEHOLDER,
  REMOTE_IMAGE_PLACEHOLDER,
  collectImageUrls,
  isRemoteImageUrl,
  isSafeInlineImageUrl,
  rewriteMarkdownImages,
} from "./images";
import { createMindmap, type MindmapHandle } from "./mindmap";
import {
  clearRecentFiles,
  detectLocale,
  loadLocalImage,
  loadSettings,
  onCloseRequested,
  onDragDrop,
  onFileChanged,
  openMarkdownPath,
  pickOpenMarkdown,
  pickSavePath,
  readCurrentMarkdown,
  runningInTauri,
  saveMarkdown,
  saveSettings,
  setWindowTheme,
  setWindowTitle,
  stopWatching,
  writeExportFile,
} from "./native";
import {
  DEFAULT_MARKDOWN,
  DEFAULT_SETTINGS,
  type AppSettings,
  type ColorSchemePref,
  type Language,
  type LayoutName,
  type ThemeName,
  type ViewMode,
} from "./types";
import { SelfWriteGuard } from "./watch-guard";
import { installWebviewGuard } from "./webview-guard";

const VIEW_CYCLE: ViewMode[] = ["editor", "split", "map"];

function basename(path: string | null): string {
  if (!path) return "";
  return path.split(/[/\\]/).pop() ?? path;
}

function debounce<T extends (...args: never[]) => void>(fn: T, wait: number): T {
  let timer = 0;
  return ((...args: never[]) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), wait);
  }) as T;
}

function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function startApp(root: HTMLElement): Promise<void> {
  let settings: AppSettings = { ...DEFAULT_SETTINGS, ...(await loadSettings()) };
  void setWindowTheme(settings.colorScheme);
  if (!settings.language) {
    settings.language = detectLanguage(await detectLocale());
    await saveSettings(settings);
  }

  let language: Language = settings.language ?? "en";
  let filePath: string | null = null;
  let savedContent = DEFAULT_MARKDOWN;
  let dirty = false;
  let rendering = false;
  let editLock = createEditLock(false);
  const writeGuard = new SelfWriteGuard();
  const imageCache = new Map<string, string>();

  root.innerHTML = `
    <div class="shell">
      <header class="toolbar">
        <div class="brand">
          <img class="brand-mark" src="/app-icon.png" alt="" width="22" height="22" />
          <strong class="brand-name">KnotTidy</strong>
        </div>
        <div class="toolbar-group" data-group="file">
          <button type="button" data-action="new"></button>
          <button type="button" data-action="open"></button>
          <button type="button" data-action="save"></button>
          <button type="button" data-action="save-as"></button>
          <div class="menu">
            <button type="button" data-action="recent-toggle"></button>
            <div class="menu-panel" hidden data-recent-panel></div>
          </div>
          <div class="menu">
            <button type="button" data-action="export-toggle"></button>
            <div class="menu-panel" hidden data-export-panel>
              <button type="button" data-export="html"></button>
              <button type="button" data-export="svg"></button>
              <button type="button" data-export="png1"></button>
              <button type="button" data-export="png2"></button>
              <button type="button" data-export="png3"></button>
            </div>
          </div>
        </div>
        <div class="toolbar-group" data-group="view">
          <button type="button" data-view="editor"></button>
          <button type="button" data-view="split"></button>
          <button type="button" data-view="map"></button>
        </div>
        <div class="toolbar-group" data-group="map">
          <label><span data-label="theme"></span>
            <select data-setting="theme">
              <option value="classic"></option>
              <option value="cards"></option>
              <option value="minimal"></option>
            </select>
          </label>
          <label><span data-label="layout"></span>
            <select data-setting="layout">
              <option value="tree"></option>
              <option value="two-sided"></option>
              <option value="org-chart"></option>
            </select>
          </label>
          <label><span data-label="foldDepth"></span>
            <select data-setting="fold">
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </label>
          <button type="button" data-action="fit"></button>
          <button type="button" data-action="edit-lock"></button>
          <label><span data-label="colorScheme"></span>
            <select data-setting="scheme">
              <option value="light"></option>
              <option value="dark"></option>
              <option value="system"></option>
            </select>
          </label>
        </div>
        <div class="toolbar-group grow"></div>
        <div class="toolbar-group">
          <label><span data-label="language"></span>
            <select data-setting="language"></select>
          </label>
        </div>
      </header>
      <div class="banner" hidden data-banner>
        <span data-banner-text></span>
        <button type="button" data-action="reload"></button>
        <button type="button" data-action="keep-local"></button>
      </div>
      <main class="workspace" data-view-mode="split">
        <section class="pane editor-pane">
          <div class="editor-status" data-editor-status hidden></div>
          <div data-editor-host></div>
        </section>
        <div class="splitter" data-splitter tabindex="0" role="separator" aria-orientation="vertical"></div>
        <section class="pane map-pane">
          <svg class="map-svg" data-map></svg>
          <div class="map-toolbar" data-map-toolbar></div>
          <div class="view-settings">
            <button type="button" data-action="view-settings-toggle"></button>
            <div class="view-settings-panel" hidden data-view-settings>
              <label>
                <span data-label="wrapWidth"></span>
                <input type="range" min="0" max="4" step="0.5" data-setting="maxWidth" />
                <strong data-max-width-value></strong>
              </label>
              <p class="view-settings-hint" data-label="wrapWidthHint"></p>
            </div>
          </div>
        </section>
      </main>
      <div class="drop-hint" hidden data-drop-hint></div>
      <dialog class="confirm" data-confirm>
        <form method="dialog">
          <h2 data-confirm-title></h2>
          <p data-confirm-body></p>
          <div class="confirm-actions">
            <button value="save" data-confirm-save></button>
            <button value="discard" data-confirm-discard></button>
            <button value="cancel" data-confirm-cancel></button>
          </div>
        </form>
      </dialog>
    </div>
  `;

  const editor = createEditor(root.querySelector("[data-editor-host]")!);
  const svg = root.querySelector<SVGSVGElement>("[data-map]")!;
  const mindmap: MindmapHandle = createMindmap(
    svg,
    root.querySelector("[data-map-toolbar]")!,
    {
      theme: settings.theme,
      layout: settings.layout,
      colorScheme: settings.colorScheme,
      maxWidth: normalizeMaxWidth(settings.maxWidth, DEFAULT_MAX_WIDTH),
    },
  );

  const workspace = root.querySelector<HTMLElement>(".workspace")!;
  const splitter = root.querySelector<HTMLElement>("[data-splitter]")!;
  const banner = root.querySelector<HTMLElement>("[data-banner]")!;
  const confirmDialog = root.querySelector<HTMLDialogElement>("[data-confirm]")!;
  const recentPanel = root.querySelector<HTMLElement>("[data-recent-panel]")!;
  const exportPanel = root.querySelector<HTMLElement>("[data-export-panel]")!;

  const label = (key: MessageKey) => t(language, key);

  const applyChromeTheme = () => {
    const scheme = settings.colorScheme;
    const dark =
      scheme === "dark" ||
      (scheme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    void setWindowTheme(scheme);
  };

  const updateTitle = async () => {
    const name = filePath ? basename(filePath) : label("untitled");
    const title = `${dirty ? "*" : ""}${name} — ${label("appName")}`;
    await setWindowTitle(title);
  };

  const persistSettings = async () => {
    settings.language = language;
    await saveSettings(settings);
  };

  const renderRecent = () => {
    if (!settings.recentFiles.length) {
      recentPanel.innerHTML = `<p class="menu-empty">${label("noRecent")}</p>`;
      return;
    }
    recentPanel.innerHTML =
      settings.recentFiles
        .map(
          (path) =>
            `<button type="button" data-recent="${path.replaceAll('"', "&quot;")}">${basename(path)}</button>`,
        )
        .join("") +
      `<button type="button" data-action="clear-recent">${label("clearRecent")}</button>`;
  };

  const applyLanguage = () => {
    document.documentElement.lang = language;
    root.querySelector('[data-action="new"]')!.textContent = label("newFile");
    root.querySelector('[data-action="open"]')!.textContent = label("open");
    root.querySelector('[data-action="save"]')!.textContent = label("save");
    root.querySelector('[data-action="save-as"]')!.textContent = label("saveAs");
    root.querySelector('[data-action="recent-toggle"]')!.textContent = label("recent");
    root.querySelector('[data-action="export-toggle"]')!.textContent = label("export");
    root.querySelector('[data-export="html"]')!.textContent = label("exportHtml");
    root.querySelector('[data-export="svg"]')!.textContent = label("exportSvg");
    root.querySelector('[data-export="png1"]')!.textContent = label("exportPng1");
    root.querySelector('[data-export="png2"]')!.textContent = label("exportPng2");
    root.querySelector('[data-export="png3"]')!.textContent = label("exportPng3");
    root.querySelector('[data-view="editor"]')!.textContent = label("viewEditor");
    root.querySelector('[data-view="split"]')!.textContent = label("viewSplit");
    root.querySelector('[data-view="map"]')!.textContent = label("viewMap");
    root.querySelector('[data-label="theme"]')!.textContent = label("theme");
    root.querySelector('[data-label="layout"]')!.textContent = label("layout");
    root.querySelector('[data-label="foldDepth"]')!.textContent = label("foldDepth");
    root.querySelector('[data-label="colorScheme"]')!.textContent = label("colorScheme");
    root.querySelector('[data-action="fit"]')!.textContent = label("fit");
    root.querySelector('[data-action="edit-lock"]')!.textContent = editLock.locked
      ? label("editUnlock")
      : label("editLock");
    root.querySelector('[data-action="view-settings-toggle"]')!.textContent = label("viewSettings");
    root.querySelector('[data-label="language"]')!.textContent = label("language");
    root.querySelector('[data-label="wrapWidth"]')!.textContent = label("wrapWidth");
    root.querySelector('[data-label="wrapWidthHint"]')!.textContent = label("wrapWidthHint");
    const languageSelect = root.querySelector<HTMLSelectElement>('[data-setting="language"]')!;
    languageSelect.innerHTML = LOCALES.map(
      (code) => `<option value="${code}">${languageLabel(language, code)}</option>`,
    ).join("");
    languageSelect.value = language;
    root.querySelector('[data-banner-text]')!.textContent = label("externalBanner");
    root.querySelector('[data-action="reload"]')!.textContent = label("reload");
    root.querySelector('[data-action="keep-local"]')!.textContent = label("keepLocal");
    root.querySelector("[data-drop-hint]")!.textContent = label("dropHint");
    root.querySelector("[data-confirm-title]")!.textContent = label("unsavedTitle");
    root.querySelector("[data-confirm-body]")!.textContent = label("unsavedBody");
    root.querySelector("[data-confirm-save]")!.textContent = label("save");
    root.querySelector("[data-confirm-discard]")!.textContent = label("dontSave");
    root.querySelector("[data-confirm-cancel]")!.textContent = label("cancel");
    const themeSelect = root.querySelector<HTMLSelectElement>('[data-setting="theme"]')!;
    themeSelect.options[0].text = label("themeClassic");
    themeSelect.options[1].text = label("themeCards");
    themeSelect.options[2].text = label("themeMinimal");
    const layoutSelect = root.querySelector<HTMLSelectElement>('[data-setting="layout"]')!;
    layoutSelect.options[0].text = label("layoutTree");
    layoutSelect.options[1].text = label("layoutTwoSided");
    layoutSelect.options[2].text = label("layoutOrgChart");
    const schemeSelect = root.querySelector<HTMLSelectElement>('[data-setting="scheme"]')!;
    schemeSelect.options[0].text = label("light");
    schemeSelect.options[1].text = label("dark");
    schemeSelect.options[2].text = label("followSystem");
    applyLockChrome();
    renderRecent();
    void updateTitle();
  };

  const applyLockChrome = () => {
    const status = root.querySelector<HTMLElement>("[data-editor-status]")!;
    status.hidden = !editLock.locked;
    status.textContent = label("editLocked");
    const saveButton = root.querySelector<HTMLButtonElement>('[data-action="save"]')!;
    saveButton.disabled = !canOverwriteSave(editLock);
    editor.setLocked(editLock.locked);
    root.querySelector('[data-action="edit-lock"]')!.textContent = editLock.locked
      ? label("editUnlock")
      : label("editLock");
  };

  const syncMaxWidthControl = () => {
    const slider = root.querySelector<HTMLInputElement>('[data-setting="maxWidth"]')!;
    const value = normalizeMaxWidth(settings.maxWidth, DEFAULT_MAX_WIDTH);
    const stopIndex = MAX_WIDTH_SNAP_STOPS.indexOf(value as (typeof MAX_WIDTH_SNAP_STOPS)[number]);
    slider.value = String(stopIndex === -1 ? 1.5 : stopIndex);
    const readout = root.querySelector<HTMLElement>("[data-max-width-value]")!;
    readout.textContent = value === 0 ? label("wrapNone") : `${value}px`;
  };

  const applyViewMode = () => {
    workspace.dataset.viewMode = settings.viewMode;
    root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((button) => {
      button.classList.toggle("active", button.dataset.view === settings.viewMode);
    });
    workspace.style.setProperty("--split-ratio", String(settings.splitRatio));
    requestAnimationFrame(() => mindmap.fit());
  };

  const resolveImages = async (markdown: string): Promise<{ markdown: string; images: Record<string, string> }> => {
    const images: Record<string, string> = {};
    const urls = collectImageUrls(markdown);
    for (const url of urls) {
      if (isRemoteImageUrl(url)) {
        images[url] = REMOTE_IMAGE_PLACEHOLDER;
        continue;
      }
      if (isSafeInlineImageUrl(url)) {
        images[url] = url;
        continue;
      }
      if (imageCache.has(url)) {
        images[url] = imageCache.get(url)!;
        continue;
      }
      if (!filePath || !runningInTauri()) {
        images[url] = MISSING_IMAGE_PLACEHOLDER;
        continue;
      }
      try {
        const payload = await loadLocalImage(filePath, url);
        imageCache.set(url, payload.dataUrl);
        images[url] = payload.dataUrl;
      } catch {
        images[url] = MISSING_IMAGE_PLACEHOLDER;
      }
    }
    const rewritten = rewriteMarkdownImages(markdown, (url) => images[url] ?? url);
    return { markdown: rewritten, images };
  };

  const renderMap = async (fit = false) => {
    if (rendering) return;
    rendering = true;
    try {
      const prepared = await resolveImages(editor.getValue());
      mindmap.render(prepared.markdown, fit);
    } finally {
      rendering = false;
    }
  };

  const scheduleRender = debounce(() => {
    void renderMap(false);
  }, 150);

  const setDirty = (next: boolean) => {
    dirty = next;
    void updateTitle();
  };

  const confirmUnsaved = async (): Promise<"save" | "discard" | "cancel"> => {
    if (!dirty) return "discard";
    confirmDialog.returnValue = "cancel";
    confirmDialog.showModal();
    const value = await new Promise<string>((resolve) => {
      confirmDialog.addEventListener(
        "close",
        () => resolve(confirmDialog.returnValue || "cancel"),
        { once: true },
      );
    });
    if (value === "save" || value === "discard") return value;
    return "cancel";
  };

  const loadDocument = async (path: string, content: string) => {
    filePath = path;
    savedContent = content;
    imageCache.clear();
    editor.setValue(content);
    setDirty(false);
    banner.hidden = true;
    await renderMap(true);
    settings = { ...DEFAULT_SETTINGS, ...(await loadSettings()) };
    settings.maxWidth = normalizeMaxWidth(settings.maxWidth, DEFAULT_MAX_WIDTH);
    syncMaxWidthControl();
    renderRecent();
  };

  const openPath = async (path: string) => {
    if (!path.toLowerCase().endsWith(".md") && !path.toLowerCase().endsWith(".markdown")) {
      return;
    }
    const decision = await confirmUnsaved();
    if (decision === "cancel") return;
    if (decision === "save") {
      const saved = await saveCurrent();
      if (!saved) return;
    }
    try {
      if (!runningInTauri()) return;
      const payload = await openMarkdownPath(path);
      await loadDocument(payload.path, payload.content);
    } catch {
      window.alert(label("openFailed"));
    }
  };

  const saveToPath = async (path: string): Promise<boolean> => {
    try {
      const content = editor.getValue();
      writeGuard.recordWrite(content);
      if (runningInTauri()) {
        const payload = await saveMarkdown(path, content);
        filePath = payload.path;
      } else {
        filePath = path;
        downloadBlob(basename(path) || "untitled.md", new Blob([content], { type: "text/markdown" }));
      }
      savedContent = content;
      setDirty(false);
      settings = { ...DEFAULT_SETTINGS, ...(await loadSettings()) };
      settings.maxWidth = normalizeMaxWidth(settings.maxWidth, DEFAULT_MAX_WIDTH);
      renderRecent();
      return true;
    } catch {
      window.alert(label("saveFailed"));
      return false;
    }
  };

  const saveCurrent = async (): Promise<boolean> => {
    if (!canOverwriteSave(editLock) && filePath) {
      window.alert(label("saveLocked"));
      return false;
    }
    if (!filePath) return saveAs();
    return saveToPath(filePath);
  };

  const saveAs = async (): Promise<boolean> => {
    const path = await pickSavePath(
      basename(filePath) || "untitled.md",
      label("markdownFilter"),
      ["md", "markdown"],
    );
    if (!path) return false;
    return saveToPath(path);
  };

  const newFile = async () => {
    const decision = await confirmUnsaved();
    if (decision === "cancel") return;
    if (decision === "save") {
      const saved = await saveCurrent();
      if (!saved) return;
    }
    await stopWatching();
    filePath = null;
    savedContent = DEFAULT_MARKDOWN;
    imageCache.clear();
    editor.setValue(DEFAULT_MARKDOWN);
    setDirty(false);
    banner.hidden = true;
    await renderMap(true);
  };

  const exportFile = async (kind: "html" | "svg" | "png", scale: 1 | 2 | 3 = 1) => {
    try {
      const prepared = await resolveImages(editor.getValue());
      mindmap.render(
        applyExportFrontmatter(prepared.markdown, {
          theme: settings.theme,
          layout: settings.layout,
          colorScheme: settings.colorScheme,
          maxWidth: settings.maxWidth,
        }),
        false,
      );
      const stem = (basename(filePath) || "knottidy").replace(/\.(md|markdown)$/i, "");
      if (kind === "html") {
        const html = buildOfflineHtml({
          title: stem,
          markdown: prepared.markdown,
          images: prepared.images,
          theme: settings.theme,
          layout: settings.layout,
          colorScheme: settings.colorScheme,
          maxWidth: settings.maxWidth,
        });
        const path = await pickSavePath(`${stem}.html`, label("htmlFilter"), ["html"]);
        if (!path) return;
        if (runningInTauri()) {
          await writeExportFile(path, new TextEncoder().encode(html));
        } else {
          downloadBlob(`${stem}.html`, new Blob([html], { type: "text/html" }));
        }
        return;
      }
      if (kind === "svg") {
        const svgText = mindmap.exportSvg();
        const path = await pickSavePath(`${stem}.svg`, label("svgFilter"), ["svg"]);
        if (!path) return;
        if (runningInTauri()) {
          await writeExportFile(path, new TextEncoder().encode(svgText));
        } else {
          downloadBlob(`${stem}.svg`, new Blob([svgText], { type: "image/svg+xml" }));
        }
        return;
      }
      const blob = await mindmap.exportPng(scale);
      const path = await pickSavePath(`${stem}@${scale}x.png`, label("pngFilter"), ["png"]);
      if (!path) return;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (runningInTauri()) {
        await writeExportFile(path, bytes);
      } else {
        downloadBlob(`${stem}@${scale}x.png`, blob);
      }
    } catch {
      window.alert(label("exportFailed"));
    } finally {
      await renderMap(false);
    }
  };

  editor.setValue(DEFAULT_MARKDOWN);
  editor.onChange((value) => {
    setDirty(value !== savedContent);
    scheduleRender();
  });

  root.querySelector('[data-setting="theme"]')!.addEventListener("change", (event) => {
    settings.theme = (event.target as HTMLSelectElement).value as ThemeName;
    mindmap.setTheme(settings.theme);
    void persistSettings();
  });
  root.querySelector('[data-setting="layout"]')!.addEventListener("change", (event) => {
    settings.layout = (event.target as HTMLSelectElement).value as LayoutName;
    mindmap.setLayout(settings.layout);
    void persistSettings();
  });
  root.querySelector('[data-setting="scheme"]')!.addEventListener("change", (event) => {
    settings.colorScheme = (event.target as HTMLSelectElement).value as ColorSchemePref;
    applyChromeTheme();
    mindmap.setColorScheme(settings.colorScheme);
    void persistSettings();
  });
  root.querySelector('[data-setting="fold"]')!.addEventListener("change", (event) => {
    mindmap.foldToLevel(Number((event.target as HTMLSelectElement).value));
  });

  (root.querySelector('[data-setting="theme"]') as HTMLSelectElement).value = settings.theme;
  (root.querySelector('[data-setting="layout"]') as HTMLSelectElement).value = settings.layout;
  (root.querySelector('[data-setting="scheme"]') as HTMLSelectElement).value = settings.colorScheme;
  settings.maxWidth = normalizeMaxWidth(settings.maxWidth, DEFAULT_MAX_WIDTH);
  syncMaxWidthControl();

  root.querySelector('[data-setting="maxWidth"]')!.addEventListener("input", (event) => {
    const raw = Number((event.target as HTMLInputElement).value);
    const index = Math.min(4, Math.max(0, Math.round(raw)));
    settings.maxWidth = MAX_WIDTH_SNAP_STOPS[index] ?? DEFAULT_MAX_WIDTH;
    mindmap.setMaxWidth(settings.maxWidth);
    syncMaxWidthControl();
    void persistSettings();
    void renderMap(false);
  });

  root.querySelector('[data-setting="language"]')!.addEventListener("change", (event) => {
    language = (event.target as HTMLSelectElement).value as Language;
    applyLanguage();
    void persistSettings();
  });

  root.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const action = target.dataset.action;
    const view = target.dataset.view as ViewMode | undefined;
    const exportKind = target.dataset.export;
    const recent = target.dataset.recent;
    if (view) {
      settings.viewMode = view;
      applyViewMode();
      void persistSettings();
    }
    if (recent) {
      recentPanel.hidden = true;
      void openPath(recent);
    }
    if (exportKind === "html") void exportFile("html");
    if (exportKind === "svg") void exportFile("svg");
    if (exportKind === "png1") void exportFile("png", 1);
    if (exportKind === "png2") void exportFile("png", 2);
    if (exportKind === "png3") void exportFile("png", 3);
    if (!action) {
      if (!target.closest(".menu")) {
        recentPanel.hidden = true;
        exportPanel.hidden = true;
      }
      if (!target.closest(".view-settings")) {
        root.querySelector<HTMLElement>("[data-view-settings]")!.hidden = true;
      }
      return;
    }
    if (action === "new") void newFile();
    if (action === "open") {
      void (async () => {
        const path = await pickOpenMarkdown();
        if (path) await openPath(path);
      })();
    }
    if (action === "save") void saveCurrent();
    if (action === "save-as") void saveAs();
    if (action === "fit") mindmap.fit();
    if (action === "edit-lock") {
      editLock = toggleEditLock(editLock);
      applyLockChrome();
    }
    if (action === "view-settings-toggle") {
      const panel = root.querySelector<HTMLElement>("[data-view-settings]")!;
      panel.hidden = !panel.hidden;
    }
    if (action === "recent-toggle") {
      exportPanel.hidden = true;
      recentPanel.hidden = !recentPanel.hidden;
      renderRecent();
    }
    if (action === "export-toggle") {
      recentPanel.hidden = true;
      exportPanel.hidden = !exportPanel.hidden;
    }
    if (action === "clear-recent") {
      void clearRecentFiles().then((next) => {
        settings = next;
        renderRecent();
      });
    }
    if (action === "reload" && filePath) {
      void readCurrentMarkdown(filePath).then((payload) => loadDocument(payload.path, payload.content));
    }
    if (action === "keep-local") {
      banner.hidden = true;
    }
  });

  let dragging = false;
  splitter.addEventListener("pointerdown", (event) => {
    dragging = true;
    splitter.setPointerCapture(event.pointerId);
  });
  splitter.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const rect = workspace.getBoundingClientRect();
    const ratio = Math.min(0.8, Math.max(0.2, (event.clientX - rect.left) / rect.width));
    settings.splitRatio = Number(ratio.toFixed(3));
    workspace.style.setProperty("--split-ratio", String(settings.splitRatio));
  });
  splitter.addEventListener("pointerup", () => {
    dragging = false;
    void persistSettings();
    mindmap.fit();
  });

  installWebviewGuard({
    isDirty: () => dirty,
  });

  window.addEventListener("keydown", (event) => {
    const mod = event.ctrlKey || event.metaKey;
    if (!mod) return;
    if (event.key.toLowerCase() === "l") {
      event.preventDefault();
      editLock = toggleEditLock(editLock);
      applyLockChrome();
    } else if (event.key.toLowerCase() === "s" && event.shiftKey) {
      event.preventDefault();
      void saveAs();
    } else if (event.key.toLowerCase() === "s") {
      event.preventDefault();
      void saveCurrent();
    } else if (event.key === "\\" || event.code === "Backslash") {
      event.preventDefault();
      const index = VIEW_CYCLE.indexOf(settings.viewMode);
      settings.viewMode = VIEW_CYCLE[(index + 1) % VIEW_CYCLE.length];
      applyViewMode();
      void persistSettings();
    } else if (event.key === "0") {
      event.preventDefault();
      mindmap.fit();
    } else if (event.key.toLowerCase() === "n") {
      event.preventDefault();
      void newFile();
    } else if (event.key.toLowerCase() === "o") {
      event.preventDefault();
      void pickOpenMarkdown().then((path) => {
        if (path) void openPath(path);
      });
    }
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (settings.colorScheme === "system") {
      applyChromeTheme();
      mindmap.setColorScheme("system");
    }
  });

  await onFileChanged((payload) => {
    if (!filePath || payload.path !== filePath) return;
    if (writeGuard.shouldIgnore(payload.content)) return;
    if (!dirty) {
      if (payload.content != null) {
        void loadDocument(payload.path, payload.content);
      }
      return;
    }
    banner.hidden = false;
  });

  await onDragDrop((paths) => {
    const markdown = paths.find((path) => /\.(md|markdown)$/i.test(path));
    if (markdown) void openPath(markdown);
  });

  await onCloseRequested(async () => {
    const decision = await confirmUnsaved();
    if (decision === "cancel") return false;
    if (decision === "save") return saveCurrent();
    setDirty(false);
    return true;
  });

  applyChromeTheme();
  applyLanguage();
  applyLockChrome();
  applyViewMode();
  await renderMap(true);
}
