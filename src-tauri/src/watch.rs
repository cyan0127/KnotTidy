use sha2::{Digest, Sha256};
use std::time::{Duration, Instant};

pub fn content_hash(content: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(content.as_bytes());
    hex::encode(hasher.finalize())
}

/// Ignores filesystem events caused by KnotTidy's own saves.
#[derive(Debug, Default)]
pub struct SelfWriteGuard {
    last_hash: Option<String>,
    last_write: Option<Instant>,
    window: Duration,
}

impl SelfWriteGuard {
    pub fn new() -> Self {
        Self {
            last_hash: None,
            last_write: None,
            window: Duration::from_millis(1500),
        }
    }

    pub fn record_write(&mut self, content: &str) {
        self.last_hash = Some(content_hash(content));
        self.last_write = Some(Instant::now());
    }

    /// Returns true when the on-disk content is KnotTidy's own write.
    pub fn should_ignore_content(&self, disk_content: &str) -> bool {
        match &self.last_hash {
            Some(hash) => hash == &content_hash(disk_content),
            None => false,
        }
    }

    /// Backup for the brief moment after save when the file may be mid-flush.
    pub fn in_self_write_window(&self) -> bool {
        self.last_write
            .map(|at| at.elapsed() < self.window)
            .unwrap_or(false)
    }

    pub fn should_ignore_event(&self, disk_content: Option<&str>) -> bool {
        if let Some(content) = disk_content {
            if self.should_ignore_content(content) {
                return true;
            }
        }
        disk_content.is_none() && self.in_self_write_window()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn self_write_hash_is_ignored() {
        let mut guard = SelfWriteGuard::new();
        guard.record_write("# saved by knottidy\n");
        assert!(guard.should_ignore_content("# saved by knottidy\n"));
        assert!(!guard.should_ignore_content("# edited elsewhere\n"));
    }

    #[test]
    fn external_change_is_not_ignored_after_hash_mismatch() {
        let mut guard = SelfWriteGuard::new();
        guard.record_write("local save");
        assert!(!guard.should_ignore_event(Some("external edit")));
    }

    #[test]
    fn unreadable_file_during_self_write_window_is_ignored() {
        let mut guard = SelfWriteGuard::new();
        guard.record_write("pending");
        assert!(guard.should_ignore_event(None));
    }
}
