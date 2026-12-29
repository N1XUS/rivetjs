// Ported from HeroUI v3.2.6 packages/react/src/components/header/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { HeaderRoot } from "./header.tsx";
import type { HeaderRootProps } from "./header.tsx";

/** The small heading above a section in a `ListBox`, a `Menu` or a `Dropdown`. */
export const Header = HeaderRoot;

/** The props of the part by name, such as `Header["Props"]`. */
export type Header = {
  Props: HeaderRootProps;
};

export { HeaderRoot };

export type { HeaderRootProps, HeaderRootProps as HeaderProps } from "./header.tsx";

export { headerVariants } from "../../../styles/src/components/header/index.ts";
