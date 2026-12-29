// Ported from HeroUI v3.2.6 packages/react/src/components/scroll-shadow/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ScrollShadowRootProps } from "./scroll-shadow.tsx";
import { ScrollShadowRoot } from "./scroll-shadow.tsx";

/** A box that scrolls, with fades at the edges behind which there is more to see. */
export const ScrollShadow = Object.assign(ScrollShadowRoot, {
  Root: ScrollShadowRoot,
});

/** The props by name, such as `ScrollShadow["RootProps"]`. */
export type ScrollShadow = {
  Props: ScrollShadowRootProps;
  RootProps: ScrollShadowRootProps;
};

export { ScrollShadowRoot };

export type {
  ScrollShadowRootProps,
  ScrollShadowRootProps as ScrollShadowProps,
  ScrollShadowVisibility,
} from "./scroll-shadow.tsx";

export { scrollShadowVariants } from "../../../styles/src/components/scroll-shadow/index.ts";

export type { ScrollShadowVariants } from "../../../styles/src/components/scroll-shadow/index.ts";

export { useScrollShadow } from "./use-scroll-shadow.tsx";

export type { UseScrollShadowProps } from "./use-scroll-shadow.tsx";
