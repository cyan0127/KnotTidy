export const REMOTE_IMAGE_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">
      <rect width="160" height="48" rx="6" fill="#e8eeec"/>
      <text x="80" y="28" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#3d4a46">Image blocked</text>
    </svg>`,
  );

export const MISSING_IMAGE_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">
      <rect width="160" height="48" rx="6" fill="#f3eee8"/>
      <text x="80" y="28" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5c534c">Image unavailable</text>
    </svg>`,
  );

const MARKDOWN_IMAGE = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const HTML_IMAGE = /<img\b([^>]*?)>/gi;
const SRC_ATTR = /\bsrc\s*=\s*(["'])(.*?)\1/i;

export function isRemoteImageUrl(url: string): boolean {
  const value = url.trim().toLowerCase();
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("//") ||
    value.startsWith("\\\\")
  );
}

export function isSafeInlineImageUrl(url: string): boolean {
  const value = url.trim().toLowerCase();
  return value.startsWith("data:image/") || value.startsWith("blob:");
}

export function collectImageUrls(markdown: string): string[] {
  const urls = new Set<string>();
  for (const match of markdown.matchAll(MARKDOWN_IMAGE)) {
    urls.add(match[2]);
  }
  for (const match of markdown.matchAll(HTML_IMAGE)) {
    const src = match[1].match(SRC_ATTR)?.[2];
    if (src) urls.add(src);
  }
  return [...urls];
}

export function rewriteMarkdownImages(
  markdown: string,
  resolve: (url: string) => string,
): string {
  const withMarkdown = markdown.replace(MARKDOWN_IMAGE, (_all, alt: string, url: string) => {
    return `![${alt}](${resolve(url)})`;
  });
  return withMarkdown.replace(HTML_IMAGE, (tag, attrs: string) => {
    const src = attrs.match(SRC_ATTR)?.[2];
    if (!src) return tag;
    return tag.replace(SRC_ATTR, `src="${resolve(src)}"`);
  });
}

export function blockRemoteImages(markdown: string, placeholder = REMOTE_IMAGE_PLACEHOLDER): string {
  return rewriteMarkdownImages(markdown, (url) =>
    isRemoteImageUrl(url) ? placeholder : url,
  );
}

export function containsRemoteImageUrl(text: string): boolean {
  return collectImageUrls(text).some(isRemoteImageUrl);
}
