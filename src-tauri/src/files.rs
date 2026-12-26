use crate::images::{mime_for_path, read_image_bytes, resolve_scoped_image};
use crate::watch::{content_hash, SelfWriteGuard};
use base64::Engine;
use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};

#[derive(Default)]
pub struct AppState {
    pub allowed_docs: Mutex<HashSet<PathBuf>>,
    pub allowed_writes: Mutex<HashSet<PathBuf>>,
    pub current_doc: Mutex<Option<PathBuf>>,
    pub write_guard: Mutex<SelfWriteGuard>,
    pub watcher: Mutex<Option<RecommendedWatcher>>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FilePayload {
    pub path: String,
    pub content: String,
    pub hash: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImagePayload {
    pub mime: String,
    pub data_url: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WatchEvent {
    pub path: String,
    pub content: Option<String>,
    pub hash: Option<String>,
    pub ignored: bool,
}

fn canonicalize_existing(path: &Path) -> Result<PathBuf, String> {
    path.canonicalize().map_err(|e| e.to_string())
}

fn is_markdown(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| ext.eq_ignore_ascii_case("md") || ext.eq_ignore_ascii_case("markdown"))
        .unwrap_or(false)
}

pub fn allow_document(state: &AppState, path: &Path) -> Result<PathBuf, String> {
    let canonical = if path.exists() {
        canonicalize_existing(path)?
    } else {
        path.to_path_buf()
    };
    state
        .allowed_docs
        .lock()
        .map_err(|e| e.to_string())?
        .insert(canonical.clone());
    state
        .allowed_writes
        .lock()
        .map_err(|e| e.to_string())?
        .insert(canonical.clone());
    Ok(canonical)
}

pub fn allow_export_path(state: &AppState, path: &Path) -> Result<PathBuf, String> {
    let canonical = if let Some(parent) = path.parent() {
        if parent.exists() {
            parent
                .canonicalize()
                .map_err(|e| e.to_string())?
                .join(path.file_name().ok_or("invalid export path")?)
        } else {
            path.to_path_buf()
        }
    } else {
        path.to_path_buf()
    };
    state
        .allowed_writes
        .lock()
        .map_err(|e| e.to_string())?
        .insert(canonical.clone());
    Ok(canonical)
}

fn ensure_allowed_doc(state: &AppState, path: &Path) -> Result<PathBuf, String> {
    let canonical = canonicalize_existing(path)?;
    let allowed = state.allowed_docs.lock().map_err(|e| e.to_string())?;
    if allowed.contains(&canonical) {
        Ok(canonical)
    } else {
        Err("path was not selected by the user".into())
    }
}

fn ensure_allowed_write(state: &AppState, path: &Path) -> Result<PathBuf, String> {
    let canonical = if path.exists() {
        canonicalize_existing(path)?
    } else if let Some(parent) = path.parent() {
        parent
            .canonicalize()
            .map_err(|e| e.to_string())?
            .join(path.file_name().ok_or("invalid path")?)
    } else {
        path.to_path_buf()
    };
    let allowed = state.allowed_writes.lock().map_err(|e| e.to_string())?;
    if allowed.iter().any(|item| item == &canonical || item == path) {
        Ok(canonical)
    } else {
        Err("path was not selected by the user".into())
    }
}

pub fn read_markdown(state: &AppState, path: &str) -> Result<FilePayload, String> {
    let canonical = ensure_allowed_doc(state, Path::new(path))?;
    if !is_markdown(&canonical) {
        return Err("only Markdown files can be opened".into());
    }
    let content = fs::read_to_string(&canonical).map_err(|e| e.to_string())?;
    Ok(FilePayload {
        hash: content_hash(&content),
        path: canonical.to_string_lossy().into_owned(),
        content,
    })
}

pub fn write_markdown(state: &AppState, path: &str, content: &str) -> Result<FilePayload, String> {
    let target = Path::new(path);
    let canonical = ensure_allowed_write(state, target)?;
    if let Some(parent) = canonical.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    {
        let mut guard = state.write_guard.lock().map_err(|e| e.to_string())?;
        guard.record_write(content);
    }
    fs::write(&canonical, content).map_err(|e| e.to_string())?;
    let stored = canonical
        .canonicalize()
        .unwrap_or_else(|_| canonical.clone());
    allow_document(state, &stored)?;
    *state.current_doc.lock().map_err(|e| e.to_string())? = Some(stored.clone());
    Ok(FilePayload {
        hash: content_hash(content),
        path: stored.to_string_lossy().into_owned(),
        content: content.to_string(),
    })
}

pub fn write_bytes(state: &AppState, path: &str, bytes: &[u8]) -> Result<String, String> {
    let canonical = ensure_allowed_write(state, Path::new(path))?;
    if let Some(parent) = canonical.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&canonical, bytes).map_err(|e| e.to_string())?;
    Ok(canonical.to_string_lossy().into_owned())
}

pub fn load_scoped_image(
    state: &AppState,
    document_path: &str,
    relative: &str,
) -> Result<ImagePayload, String> {
    let doc = ensure_allowed_doc(state, Path::new(document_path))?;
    let image = resolve_scoped_image(&doc, relative).map_err(|e| e.to_string())?;
    let bytes = read_image_bytes(&image).map_err(|e| e.to_string())?;
    let mime = mime_for_path(&image);
    let encoded = base64::engine::general_purpose::STANDARD.encode(bytes);
    Ok(ImagePayload {
        mime: mime.to_string(),
        data_url: format!("data:{mime};base64,{encoded}"),
    })
}

pub fn start_watch(app: AppHandle, path: &str) -> Result<(), String> {
    let state = app.state::<AppState>();
    let canonical = ensure_allowed_doc(&state, Path::new(path))?;
    *state.current_doc.lock().map_err(|e| e.to_string())? = Some(canonical.clone());

    let watch_root = canonical
        .parent()
        .ok_or("document has no parent directory")?
        .to_path_buf();
    let target = canonical.clone();
    let app_handle = app.clone();

    let mut watcher = notify::recommended_watcher(move |result: Result<Event, notify::Error>| {
        let Ok(event) = result else { return };
        if !matches!(
            event.kind,
            EventKind::Modify(_) | EventKind::Create(_) | EventKind::Remove(_) | EventKind::Any
        ) {
            return;
        }
        let touches_target = event.paths.iter().any(|p| {
            p == &target
                || p.file_name() == target.file_name()
                    && p.parent() == target.parent()
        });
        if !touches_target {
            return;
        }

        let disk = fs::read_to_string(&target).ok();
        let state = app_handle.state::<AppState>();
        let ignored = state
            .write_guard
            .lock()
            .map(|guard| guard.should_ignore_event(disk.as_deref()))
            .unwrap_or(false);
        if ignored {
            return;
        }
        let payload = WatchEvent {
            path: target.to_string_lossy().into_owned(),
            hash: disk.as_deref().map(content_hash),
            content: disk,
            ignored: false,
        };
        let _ = app_handle.emit("file-changed", payload);
    })
    .map_err(|e| e.to_string())?;

    watcher
        .watch(&watch_root, RecursiveMode::NonRecursive)
        .map_err(|e| e.to_string())?;
    *state.watcher.lock().map_err(|e| e.to_string())? = Some(watcher);
    Ok(())
}

pub fn stop_watch(state: &AppState) -> Result<(), String> {
    *state.watcher.lock().map_err(|e| e.to_string())? = None;
    *state.current_doc.lock().map_err(|e| e.to_string())? = None;
    Ok(())
}
