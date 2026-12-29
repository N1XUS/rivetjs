// Ported from HeroUI v3.2.6 packages/react/src/components/link/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { LinkIcon, LinkRoot } from "./link.tsx";
import type { LinkIconSpanProps, LinkRootProps } from "./link.tsx";

/** A link in the look of the library, with an icon after its words if you like. */
export const Link = Object.assign(LinkRoot, {
  Root: LinkRoot,
  Icon: LinkIcon,
});

/** The props of all parts by name, such as `Link["IconProps"]`. */
export type Link = {
  Props: LinkRootProps;
  RootProps: LinkRootProps;
  IconProps: LinkIconSpanProps;
};

export { LinkRoot, LinkIcon };

export type { LinkRootProps, LinkIconProps, LinkRootProps as LinkProps } from "./link.tsx";

export { linkVariants } from "../../../styles/src/components/link/index.ts";

export type { LinkVariants } from "../../../styles/src/components/link/index.ts";
