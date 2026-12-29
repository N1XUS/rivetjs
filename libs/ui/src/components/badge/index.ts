// Ported from HeroUI v3.2.6 packages/react/src/components/badge/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { BadgeAnchorSpanProps, BadgeLabelSpanProps, BadgeRootSpanProps } from "./badge.tsx";
import { BadgeAnchor, BadgeLabel, BadgeRoot } from "./badge.tsx";

/** A small mark on a corner of something else, for a count, a word or a dot. */
export const Badge = Object.assign(BadgeRoot, {
  Anchor: BadgeAnchor,
  Label: BadgeLabel,
  Root: BadgeRoot,
});

/** The props of all parts by name, such as `Badge["AnchorProps"]`. */
export type Badge = {
  AnchorProps: BadgeAnchorSpanProps;
  LabelProps: BadgeLabelSpanProps;
  Props: BadgeRootSpanProps;
  RootProps: BadgeRootSpanProps;
};

export { BadgeRoot, BadgeLabel, BadgeAnchor };

export type {
  BadgeRootProps,
  BadgeRootProps as BadgeProps,
  BadgeLabelProps,
  BadgeAnchorProps,
} from "./badge.tsx";

export { badgeVariants } from "../../../styles/src/components/badge/index.ts";

export type { BadgeVariants } from "../../../styles/src/components/badge/index.ts";
