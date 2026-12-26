export function hashContent(content: string): string {
  let hash = 2166136261;
  for (let i = 0; i < content.length; i += 1) {
    hash ^= content.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export class SelfWriteGuard {
  private lastHash: string | null = null;
  private lastWriteAt = 0;
  private readonly windowMs: number;

  constructor(windowMs = 1500) {
    this.windowMs = windowMs;
  }

  recordWrite(content: string, now = Date.now()): void {
    this.lastHash = hashContent(content);
    this.lastWriteAt = now;
  }

  shouldIgnore(diskContent: string | null, now = Date.now()): boolean {
    if (diskContent != null && this.lastHash === hashContent(diskContent)) {
      return true;
    }
    return diskContent == null && now - this.lastWriteAt < this.windowMs;
  }
}
