// Files open in the side panel through this plugin's file opener. Each wrapper
// registers here so a selection in its rendered markdown can be traced back to
// the file, and to the thread composer that comments on it should go to.

/** Set on each wrapper to the file's path; highlights search inside it. */
export const FILE_ATTRIBUTE = "data-inline-comments-file";

export type FileTarget = {
  element: Element;
  /** Starts a comment on `quote`, or returns null when there is no composer to add it to. */
  prepare(): ((quote: string, range: Range) => void) | null;
};

const targets = new Set<FileTarget>();

export function registerFileTarget(target: FileTarget) {
  targets.add(target);
  return () => {
    targets.delete(target);
  };
}

function markdownRoot(node: Node) {
  const element = node instanceof Element ? node : node.parentElement;
  return element?.closest("[data-markdown-preview]") ?? null;
}

/**
 * The file whose rendered markdown holds the whole current selection. Source
 * view is left alone: bb's own "Add to chat" already sends the path and lines.
 */
export function selectionInFile(): { target: FileTarget; quote: string; range: Range } | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return null;
  const range = selection.getRangeAt(0);
  const root = markdownRoot(range.startContainer);
  if (!root || markdownRoot(range.endContainer) !== root) return null;
  const quote = selection.toString().trim();
  if (!quote) return null;
  for (const target of targets) {
    if (target.element.contains(root)) return { target, quote, range: range.cloneRange() };
  }
  return null;
}
