use std::path::{Path, PathBuf};

/// Resolved on-disk location for preferences and recent files.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ConfigLocation {
    pub portable: bool,
    pub dir: PathBuf,
}

/// Portable mode is active when a marker file or a `data/` directory sits next to the executable.
pub fn is_portable_root(exe_dir: &Path) -> bool {
    exe_dir.join("portable.flag").is_file()
        || exe_dir.join("portable.txt").is_file()
        || exe_dir.join("data").is_dir()
}

/// Choose portable `data/` beside the executable, otherwise the OS app-config directory.
pub fn resolve_config_dir(exe_dir: &Path, os_config_dir: &Path) -> ConfigLocation {
    if is_portable_root(exe_dir) {
        ConfigLocation {
            portable: true,
            dir: exe_dir.join("data"),
        }
    } else {
        ConfigLocation {
            portable: false,
            dir: os_config_dir.to_path_buf(),
        }
    }
}

pub fn settings_file(config_dir: &Path) -> PathBuf {
    config_dir.join("settings.json")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use tempfile::tempdir;

    #[test]
    fn portable_flag_uses_local_data_dir() {
        let root = tempdir().unwrap();
        let exe_dir = root.path().join("app");
        let os_config = root.path().join("appdata").join("KnotTidy");
        fs::create_dir_all(&exe_dir).unwrap();
        fs::write(exe_dir.join("portable.flag"), b"").unwrap();

        let resolved = resolve_config_dir(&exe_dir, &os_config);
        assert!(resolved.portable);
        assert_eq!(resolved.dir, exe_dir.join("data"));
        assert_ne!(resolved.dir, os_config);
    }

    #[test]
    fn portable_txt_uses_local_data_dir() {
        let root = tempdir().unwrap();
        let exe_dir = root.path().join("app");
        let os_config = root.path().join("appdata").join("KnotTidy");
        fs::create_dir_all(&exe_dir).unwrap();
        fs::write(exe_dir.join("portable.txt"), b"portable").unwrap();

        let resolved = resolve_config_dir(&exe_dir, &os_config);
        assert!(resolved.portable);
        assert_eq!(resolved.dir, exe_dir.join("data"));
    }

    #[test]
    fn existing_data_dir_enables_portable_mode() {
        let root = tempdir().unwrap();
        let exe_dir = root.path().join("app");
        let os_config = root.path().join("appdata").join("KnotTidy");
        fs::create_dir_all(exe_dir.join("data")).unwrap();

        let resolved = resolve_config_dir(&exe_dir, &os_config);
        assert!(resolved.portable);
        assert_eq!(resolved.dir, exe_dir.join("data"));
    }

    #[test]
    fn standard_mode_uses_os_app_config_dir() {
        let root = tempdir().unwrap();
        let exe_dir = root.path().join("app");
        let os_config = root.path().join("AppData").join("Roaming").join("com.knottidy.desktop");
        fs::create_dir_all(&exe_dir).unwrap();

        let resolved = resolve_config_dir(&exe_dir, &os_config);
        assert!(!resolved.portable);
        assert_eq!(resolved.dir, os_config);
        assert_eq!(settings_file(&resolved.dir), os_config.join("settings.json"));
    }
}
