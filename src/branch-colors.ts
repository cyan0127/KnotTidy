export interface BranchTreeNode {
  id: string;
  children: BranchTreeNode[];
}

const branchIndexById = new Map<string, number>();

export function clearBranchColorIndex(): void {
  branchIndexById.clear();
}

/**
 * Map each top-level branch and all of its descendants to palette[i % 8].
 * The root itself is left unmapped so callers can keep a distinct root accent.
 */
export function registerBranchColorIndex(root: BranchTreeNode): Map<string, number> {
  branchIndexById.clear();
  const walk = (node: BranchTreeNode, topIndex: number | null) => {
    if (topIndex != null) branchIndexById.set(node.id, topIndex);
    node.children.forEach((child, index) => {
      walk(child, topIndex == null ? index : topIndex);
    });
  };
  walk(root, null);
  return new Map(branchIndexById);
}

export function branchColorIndexForPath(
  path: readonly string[],
  paletteSize = 8,
): number {
  if (path.length < 2) return 0;
  const topId = path[1];
  const index = branchIndexById.get(topId) ?? branchIndexById.get(path[path.length - 1]) ?? 0;
  return ((index % paletteSize) + paletteSize) % paletteSize;
}

export function sequentialBranchPaint(path: readonly string[], paletteSize = 8): string {
  return `var(--mm-branch-${branchColorIndexForPath(path, paletteSize)})`;
}

export function topLevelBranchColors(
  root: BranchTreeNode,
  palette: readonly string[],
): string[] {
  registerBranchColorIndex(root);
  return root.children.map((_, index) => palette[index % palette.length]);
}
