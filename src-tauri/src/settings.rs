use crate::config_path::{resolve_config_dir, settings_file, ConfigLocation};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub language: Option<String>,
    pub theme: String,
    pub color_scheme: String,
    pub layout: String,
    pub view_mode: String,
    pub split_ratio: f64,
    pub recent_files: Vec<String>,
    #[serde(default = "default_max_width")]
    pub max_width: i64,
}

fn default_max_width() -> i64 {
    360
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            language: None,
            theme: "classic".into(),
            color_scheme: "system".into(),
            layout: "tree".into(),
            view_mode: "split".into(),
            split_ratio: 0.42,
            recent_files: Vec::new(),
            max_width: default_max_width(),
        }
    }
}

pub fn exe_dir() -> Result<PathBuf, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    exe.parent()
        .map(|p| p.to_path_buf())
        .ok_or_else(|| "executable has no parent directory".into())
}

pub fn os_config_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_config_dir()
        .map_err(|e| e.to_string())
}

pub fn current_config_location(app: &AppHandle) -> Result<ConfigLocation, String> {
    Ok(resolve_config_dir(&exe_dir()?, &os_config_dir(app)?))
}

pub fn ensure_config_dir(dir: &Path) -> Result<(), String> {
    fs::create_dir_all(dir).map_err(|e| e.to_string())
}

pub fn load_settings(app: &AppHandle) -> Result<AppSettings, String> {
    let location = current_config_location(app)?;
    ensure_config_dir(&location.dir)?;
    let path = settings_file(&location.dir);
    if !path.exists() {
        return Ok(AppSettings::default());
    }
    let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str(&raw).or_else(|_| Ok(AppSettings::default()))
}

pub fn save_settings(app: &AppHandle, settings: &AppSettings) -> Result<(), String> {
    let location = current_config_location(app)?;
    ensure_config_dir(&location.dir)?;
    let path = settings_file(&location.dir);
    let raw = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(path, raw).map_err(|e| e.to_string())
}

pub fn push_recent(settings: &mut AppSettings, path: &str) {
    settings.recent_files.retain(|item| item != path);
    settings.recent_files.insert(0, path.to_string());
    settings.recent_files.truncate(10);
}
