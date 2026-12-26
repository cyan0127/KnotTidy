use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum ImageError {
    #[error("remote images are blocked")]
    Remote,
    #[error("path traversal or absolute path rejected")]
    Traversal,
    #[error("image is outside the document directory")]
    OutsideRoot,
    #[error("image not found")]
    NotFound,
    #[error("document has no parent directory")]
    NoDocumentRoot,
}

pub fn is_remote_url(url: &str) -> bool {
    let trimmed = url.trim();
    let lower = trimmed.to_ascii_lowercase();
    lower.starts_with("http://")
        || lower.starts_with("https://")
        || lower.starts_with("//")
        || lower.starts_with("\\\\")
}

fn looks_absolute(path: &str) -> bool {
    let p = Path::new(path);
    if p.is_absolute() {
        return true;
    }
    let bytes = path.as_bytes();
    // Windows drive letter, even when tests run on Unix.
    bytes.len() >= 2 && bytes[1] == b':' && bytes[0].is_ascii_alphabetic()
}

/// Resolve a Markdown image path against the opened document and keep it inside that directory tree.
pub fn resolve_scoped_image(document_path: &Path, relative: &str) -> Result<PathBuf, ImageError> {
    let rel = relative.trim();
    if rel.is_empty() {
        return Err(ImageError::NotFound);
    }
    if is_remote_url(rel) {
        return Err(ImageError::Remote);
    }
    if looks_absolute(rel) {
        return Err(ImageError::Traversal);
    }

    let document = document_path
        .canonicalize()
        .map_err(|_| ImageError::NotFound)?;
    let root = document
        .parent()
        .ok_or(ImageError::NoDocumentRoot)?
        .canonicalize()
        .map_err(|_| ImageError::NoDocumentRoot)?;

    let joined = root.join(rel);
    let canonical = joined.canonicalize().map_err(|_| ImageError::NotFound)?;

    if !canonical.starts_with(&root) {
        return Err(ImageError::OutsideRoot);
    }
    if !canonical.is_file() {
        return Err(ImageError::NotFound);
    }
    Ok(canonical)
}

pub fn mime_for_path(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

pub fn read_image_bytes(path: &Path) -> std::io::Result<Vec<u8>> {
    fs::read(path)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use tempfile::tempdir;

    fn write_doc_tree() -> (tempfile::TempDir, PathBuf, PathBuf) {
        let dir = tempdir().unwrap();
        let root = dir.path().join("notes");
        fs::create_dir_all(root.join("assets")).unwrap();
        let doc = root.join("map.md");
        fs::write(&doc, "# hi").unwrap();
        let image = root.join("assets").join("diagram.png");
        fs::write(&image, b"png-bytes").unwrap();
        (dir, doc, image)
    }

    #[test]
    fn allows_image_in_document_subdirectory() {
        let (_tmp, doc, image) = write_doc_tree();
        let resolved = resolve_scoped_image(&doc, "./assets/diagram.png").unwrap();
        assert_eq!(resolved, image.canonicalize().unwrap());
    }

    #[test]
    fn rejects_parent_directory_traversal() {
        let (tmp, doc, _image) = write_doc_tree();
        let secret = tmp.path().join("secret.png");
        fs::write(&secret, b"nope").unwrap();
        let err = resolve_scoped_image(&doc, "../secret.png").unwrap_err();
        assert!(matches!(
            err,
            ImageError::OutsideRoot | ImageError::Traversal | ImageError::NotFound
        ));
        // Canonical join of ../secret.png lands beside notes/, outside the document root.
        let joined = doc.parent().unwrap().join("../secret.png");
        if joined.exists() {
            let canonical = joined.canonicalize().unwrap();
            let root = doc.parent().unwrap().canonicalize().unwrap();
            assert!(!canonical.starts_with(&root));
        }
        assert!(resolve_scoped_image(&doc, "../secret.png").is_err());
    }

    #[test]
    fn rejects_remote_http_images() {
        let (_tmp, doc, _image) = write_doc_tree();
        assert_eq!(
            resolve_scoped_image(&doc, "https://example.com/a.png").unwrap_err(),
            ImageError::Remote
        );
        assert_eq!(
            resolve_scoped_image(&doc, "http://cdn.example/a.png").unwrap_err(),
            ImageError::Remote
        );
    }

    #[test]
    fn rejects_absolute_paths() {
        let (_tmp, doc, image) = write_doc_tree();
        let err = resolve_scoped_image(&doc, image.to_str().unwrap()).unwrap_err();
        assert_eq!(err, ImageError::Traversal);
    }

    #[cfg(unix)]
    #[test]
    fn rejects_symlink_escaping_document_root() {
        let (tmp, doc, _image) = write_doc_tree();
        let outside = tmp.path().join("outside.png");
        fs::write(&outside, b"escaped").unwrap();
        let link = doc.parent().unwrap().join("assets").join("escape.png");
        std::os::unix::fs::symlink(&outside, &link).unwrap();
        let err = resolve_scoped_image(&doc, "./assets/escape.png").unwrap_err();
        assert_eq!(err, ImageError::OutsideRoot);
    }
}
