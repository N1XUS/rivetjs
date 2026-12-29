// Ported from HeroUI v3.2.6 packages/react/src/components/kbd/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { KbdAbbrAbbrProps, KbdContentSpanProps, KbdRootKbdProps } from "./kbd.tsx";
import { KbdAbbr, KbdContent, KbdRoot } from "./kbd.tsx";

/** A key or a shortcut in a small box, as it looks on a keyboard. */
export const Kbd = Object.assign(KbdRoot, {
  Root: KbdRoot,
  Abbr: KbdAbbr,
  Content: KbdContent,
});

/** The props of the parts by name, such as `Kbd["AbbrProps"]`. */
export type Kbd = {
  Props: KbdRootKbdProps;
  RootProps: KbdRootKbdProps;
  AbbrProps: KbdAbbrAbbrProps;
  ContentProps: KbdContentSpanProps;
};

export { KbdRoot, KbdAbbr, KbdContent };

export type { KbdRootProps, KbdAbbrProps, KbdContentProps, KbdRootProps as KbdProps } from "./kbd.tsx";

export { kbdVariants } from "../../../styles/src/components/kbd/index.ts";

export type { KbdVariants } from "../../../styles/src/components/kbd/index.ts";

export { kbdKeysMap, kbdKeysLabelMap } from "./kbd.constants.ts";

export type { KbdKey } from "./kbd.constants.ts";
