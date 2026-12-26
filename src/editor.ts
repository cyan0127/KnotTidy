export interface EditorHandle {
  element: HTMLElement;
  getValue(): string;
  setValue(value: string): void;
  focus(): void;
  setLocked(locked: boolean): void;
  isLocked(): boolean;
  onChange(handler: (value: string) => void): void;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function highlightMarkdown(source: string): string {
  return source
    .split("\n")
    .map((line) => {
      let html = escapeHtml(line);
      html = html.replace(/^(#{1,6}\s.*)$/g, '<span class="tok-heading">$1</span>');
      html = html.replace(/(`[^`]+`)/g, '<span class="tok-code">$1</span>');
      html = html.replace(/(\*\*[^*]+\*\*)/g, '<span class="tok-strong">$1</span>');
      html = html.replace(/(\*[^*]+\*)/g, '<span class="tok-em">$1</span>');
      html = html.replace(/^(\s*[-*+]\s)/g, '<span class="tok-list">$1</span>');
      html = html.replace(/^(\s*\d+\.\s)/g, '<span class="tok-list">$1</span>');
      html = html.replace(/(!?\[[^\]]*\]\([^)]+\))/g, '<span class="tok-link">$1</span>');
      return html || " ";
    })
    .join("\n");
}

function lineCount(value: string): number {
  return Math.max(1, value.split("\n").length);
}

function indentSelection(textarea: HTMLTextAreaElement, outdent: boolean): void {
  const { selectionStart, selectionEnd, value } = textarea;
  const start = value.lastIndexOf("\n", selectionStart - 1) + 1;
  const endBreak = value.indexOf("\n", selectionEnd);
  const end = endBreak === -1 ? value.length : endBreak;
  const block = value.slice(start, end);
  const lines = block.split("\n");
  const next = lines
    .map((line) => {
      if (outdent) {
        if (line.startsWith("\t")) return line.slice(1);
        if (line.startsWith("  ")) return line.slice(2);
        return line;
      }
      return `\t${line}`;
    })
    .join("\n");
  textarea.setRangeText(next, start, end, "select");
}

export function createEditor(host: HTMLElement): EditorHandle {
  host.classList.add("editor");
  host.innerHTML = `
    <div class="editor-gutter" aria-hidden="true"></div>
    <div class="editor-surface">
      <pre class="editor-highlight" aria-hidden="true"></pre>
      <textarea class="editor-input" spellcheck="false" wrap="off"></textarea>
    </div>
  `;

  const gutter = host.querySelector<HTMLElement>(".editor-gutter")!;
  const highlight = host.querySelector<HTMLElement>(".editor-highlight")!;
  const input = host.querySelector<HTMLTextAreaElement>(".editor-input")!;
  let changeHandler: ((value: string) => void) | null = null;
  let locked = false;

  const sync = () => {
    const value = input.value;
    highlight.innerHTML = `${highlightMarkdown(value)}\n`;
    gutter.textContent = Array.from({ length: lineCount(value) }, (_, i) => String(i + 1)).join("\n");
    highlight.scrollTop = input.scrollTop;
    highlight.scrollLeft = input.scrollLeft;
    gutter.scrollTop = input.scrollTop;
  };

  const blockIfLocked = (event: Event) => {
    if (!locked) return;
    event.preventDefault();
  };

  input.addEventListener("beforeinput", (event) => {
    if (locked) event.preventDefault();
  });
  input.addEventListener("paste", blockIfLocked);
  input.addEventListener("cut", blockIfLocked);
  input.addEventListener("drop", blockIfLocked);
  input.addEventListener("input", () => {
    if (locked) {
      input.value = input.dataset.lockedValue ?? input.value;
      sync();
      return;
    }
    sync();
    changeHandler?.(input.value);
  });
  input.addEventListener("scroll", () => {
    highlight.scrollTop = input.scrollTop;
    highlight.scrollLeft = input.scrollLeft;
    gutter.scrollTop = input.scrollTop;
  });
  input.addEventListener("keydown", (event) => {
    if (locked) {
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      if (mod && (key === "z" || key === "y" || key === "x" || key === "v")) {
        event.preventDefault();
        return;
      }
      if (key === "backspace" || key === "delete" || key === "enter" || key === "tab") {
        event.preventDefault();
        return;
      }
    }
    if (event.key === "Tab") {
      event.preventDefault();
      indentSelection(input, event.shiftKey);
      sync();
      changeHandler?.(input.value);
    }
  });

  sync();

  return {
    element: host,
    getValue: () => input.value,
    setValue(value: string) {
      input.value = value;
      input.dataset.lockedValue = value;
      sync();
    },
    focus: () => input.focus(),
    setLocked(next: boolean) {
      locked = next;
      input.readOnly = next;
      input.dataset.lockedValue = input.value;
      host.classList.toggle("is-locked", next);
      input.setAttribute("aria-readonly", next ? "true" : "false");
    },
    isLocked: () => locked,
    onChange(handler) {
      changeHandler = handler;
    },
  };
}
