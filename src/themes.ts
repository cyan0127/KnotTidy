import type { Primitive, Theme } from "@markmap/core";

import {
  createCardsTheme,
  createClassicTheme,
  minimalTheme,
} from "@markmap/render";
import { sequentialBranchPaint } from "./branch-colors";
import {
  BRANCH_COLOR_DEPTH,
  CARD_NODE_PADDING,
  EDGE_OPACITY,
  FONT_FALLBACK_STACK,
  branchPalette,
  surfacesFor,
  type ResolvedScheme,
} from "./render-pipeline";
import type { ThemeName } from "./types";

const BRANCH_PAINT = /var\(--mm-branch-\d+\)/g;

function withOpacity(primitives: Primitive[], opacity: number): Primitive[] {
  return [
    {
      kind: "group",
      opacity,
      children: primitives,
    },
  ];
}

function recolorPaint(value: string | undefined, path: readonly string[], paletteSize: number) {
  if (!value) return value;
  return value.replace(BRANCH_PAINT, sequentialBranchPaint(path, paletteSize));
}

function recolorPrimitives(
  primitives: Primitive[],
  path: readonly string[],
  paletteSize: number,
): Primitive[] {
  return primitives.map((primitive) => {
    if (primitive.kind === "group") {
      return {
        ...primitive,
        children: recolorPrimitives(primitive.children, path, paletteSize),
      };
    }
    if (primitive.kind === "rect" || primitive.kind === "path") {
      return {
        ...primitive,
        fill: recolorPaint(primitive.fill, path, paletteSize),
        stroke: recolorPaint(primitive.stroke, path, paletteSize),
      };
    }
    return primitive;
  });
}

export function createKnotTidyTheme(name: ThemeName, scheme: ResolvedScheme): Theme {
  const palette = [...branchPalette(scheme)];
  const surfaces = surfacesFor(scheme);
  const base =
    name === "cards"
      ? createCardsTheme({ color: palette, colorDepth: BRANCH_COLOR_DEPTH })
      : name === "minimal"
        ? minimalTheme
        : createClassicTheme({ color: palette, colorDepth: BRANCH_COLOR_DEPTH });

  const tokens: Record<string, string> = {
    ...base.tokens,
    "mm-text": surfaces.text,
    "mm-bg": surfaces.canvas,
    "mm-card-bg": surfaces.node,
    "mm-toggle-bg": surfaces.node,
    "mm-edge": surfaces.muted,
  };
  for (const [index, color] of palette.entries()) {
    tokens[`mm-branch-${index}`] = color;
  }

  const darkTokens = {
    ...(base.darkTokens ?? {}),
    "mm-text": surfaces.text,
    "mm-bg": surfaces.canvas,
    "mm-card-bg": surfaces.node,
    "mm-toggle-bg": surfaces.node,
    "mm-edge": surfaces.muted,
  };

  const theme: Theme = {
    ...base,
    name,
    tokens,
    darkTokens,
    font: {
      ...base.font,
      family: FONT_FALLBACK_STACK,
    },
    node: {
      ...base.node,
      padding: name === "cards" ? [...CARD_NODE_PADDING] : base.node.padding,
      render(node, box, ctx) {
        return recolorPrimitives(base.node.render(node, box, ctx), ctx.path, palette.length);
      },
    },
    edge: {
      ...base.edge,
      render(from, to, ctx) {
        return withOpacity(
          recolorPrimitives(base.edge.render(from, to, ctx), ctx.node.path, palette.length),
          EDGE_OPACITY,
        );
      },
    },
    configure() {
      return createKnotTidyTheme(name, scheme);
    },
  };

  return theme;
}

export function knotTidyThemes(scheme: ResolvedScheme): Record<ThemeName, Theme> {
  return {
    classic: createKnotTidyTheme("classic", scheme),
    cards: createKnotTidyTheme("cards", scheme),
    minimal: createKnotTidyTheme("minimal", scheme),
  };
}
