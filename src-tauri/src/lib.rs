mod config_path;
mod files;
mod images;
mod settings;
mod watch;

use files::{
    allow_document, allow_export_path, load_scoped_image, read_markdown, start_watch, stop_watch,
    write_bytes, write_markdown, AppState, FilePayload, ImagePayload,
};
use settings::{current_config_location, load_settings, push_recent, save_settings, AppSettings};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
fn get_settings(app: AppHandle) -> Result<AppSettings, String> {
    load_settings(&app)
}

#[tauri::command]
fn set_settings(app: AppHandle, settings: AppSettings) -> Result<(), String> {
    save_settings(&app, &settings)
}

#[tauri::command]
fn get_config_location(app: AppHandle) -> Result<serde_json::Value, String> {
    let location = current_config_location(&app)?;
    Ok(serde_json::json!({
        "portable": location.portable,
        "dir": location.dir.to_string_lossy(),
    }))
}

#[tauri::command]
fn detect_locale() -> String {
    std::env::var("LANG")
        .or_else(|_| std::env::var("LC_ALL"))
        .unwrap_or_else(|_| "en".into())
}

#[tauri::command]
fn open_markdown_path(
    app: AppHandle,
    state: State<AppState>,
    path: String,
) -> Result<FilePayload, String> {
    allow_document(&state, std::path::Path::new(&path))?;
    let payload = read_markdown(&state, &path)?;
    start_watch(app.clone(), &payload.path)?;
    let mut settings = load_settings(&app)?;
    push_recent(&mut settings, &payload.path);
    save_settings(&app, &settings)?;
    Ok(payload)
}

#[tauri::command]
fn save_markdown(
    app: AppHandle,
    state: State<AppState>,
    path: String,
    content: String,
) -> Result<FilePayload, String> {
    allow_document(&state, std::path::Path::new(&path))?;
    let payload = write_markdown(&state, &path, &content)?;
    start_watch(app.clone(), &payload.path)?;
    let mut settings = load_settings(&app)?;
    push_recent(&mut settings, &payload.path);
    save_settings(&app, &settings)?;
    Ok(payload)
}

#[tauri::command]
fn read_current_markdown(state: State<AppState>, path: String) -> Result<FilePayload, String> {
    read_markdown(&state, &path)
}

#[tauri::command]
fn load_local_image(
    state: State<AppState>,
    document_path: String,
    relative_path: String,
) -> Result<ImagePayload, String> {
    load_scoped_image(&state, &document_path, &relative_path)
}

#[tauri::command]
fn write_export_file(
    state: State<AppState>,
    path: String,
    contents_base64: String,
) -> Result<String, String> {
    allow_export_path(&state, std::path::Path::new(&path))?;
    let bytes = base64::Engine::decode(
        &base64::engine::general_purpose::STANDARD,
        contents_base64,
    )
    .map_err(|e| e.to_string())?;
    write_bytes(&state, &path, &bytes)
}

#[tauri::command]
fn stop_watching(state: State<AppState>) -> Result<(), String> {
    stop_watch(&state)
}

#[tauri::command]
fn clear_recent_files(app: AppHandle) -> Result<AppSettings, String> {
    let mut settings = load_settings(&app)?;
    settings.recent_files.clear();
    save_settings(&app, &settings)?;
    Ok(settings)
}

#[tauri::command]
fn pick_open_markdown(app: AppHandle) -> Result<Option<String>, String> {
    let file = app
        .dialog()
        .file()
        .add_filter("Markdown", &["md", "markdown"])
        .blocking_pick_file();
    Ok(file.map(|p| p.to_string()))
}

#[tauri::command]
fn pick_save_path(
    app: AppHandle,
    default_name: String,
    filter_name: String,
    extensions: Vec<String>,
) -> Result<Option<String>, String> {
    let ext_refs: Vec<&str> = extensions.iter().map(String::as_str).collect();
    let file = app
        .dialog()
        .file()
        .add_filter(&filter_name, &ext_refs)
        .set_file_name(&default_name)
        .blocking_save_file();
    Ok(file.map(|p| p.to_string()))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .manage(AppState {
            write_guard: std::sync::Mutex::new(watch::SelfWriteGuard::new()),
            ..Default::default()
        })
        .invoke_handler(tauri::generate_handler![
            get_settings,
            set_settings,
            get_config_location,
            detect_locale,
            open_markdown_path,
            save_markdown,
            read_current_markdown,
            load_local_image,
            write_export_file,
            stop_watching,
            clear_recent_files,
            pick_open_markdown,
            pick_save_path
        ])
        .run(tauri::generate_context!())
        .expect("error while running KnotTidy");
}
