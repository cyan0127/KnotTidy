import type { Primitive, Theme } from "@markmap/core";

import {
  createCardsTheme,
  createClassicTheme,
  minimalTheme,
} from "@markmap/render";
import {
  BRANCH_COLOR_DEPTH,
  EDGE_OPACITY,
  FONT_FALLBACK_STACK,
  branchPalette,
  surfacesFor,
  type ResolvedScheme,
} from "./render-pipeline";
import type { ThemeName } from "./types";

function withOpacity(primitives: Primitive[], opacity: number): Primitive[] {
  return [
    {
      kind: "group",
      opacity,
      children: primitives,
    },
  ];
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

  return {
    ...base,
    name,
    tokens,
    darkTokens,
    font: {
      ...base.font,
      family: FONT_FALLBACK_STACK,
    },
    edge: {
      ...base.edge,
      render(from, to, ctx) {
        return withOpacity(base.edge.render(from, to, ctx), EDGE_OPACITY);
      },
    },
  };
}

export function knotTidyThemes(scheme: ResolvedScheme): Record<ThemeName, Theme> {
  return {
    classic: createKnotTidyTheme("classic", scheme),
    cards: createKnotTidyTheme("cards", scheme),
    minimal: createKnotTidyTheme("minimal", scheme),
  };
}
