import {
  FloatingTocBar,
  FloatingTocContent,
  FloatingTocItem,
  FloatingTocRoot,
  FloatingTocTrigger,
} from "./floating-toc.tsx";
import type {
  FloatingTocBarProps,
  FloatingTocContentProps,
  FloatingTocItemProps,
  FloatingTocRootProps,
  FloatingTocTriggerProps,
} from "./floating-toc.tsx";

/** The sections of a long page as short bars at its side, which open into a list of their names. */
export const FloatingToc = Object.assign(FloatingTocRoot, {
  Root: FloatingTocRoot,
  Trigger: FloatingTocTrigger,
  Bar: FloatingTocBar,
  Content: FloatingTocContent,
  Item: FloatingTocItem,
});

/** The props of the parts by name, such as `FloatingToc["ItemProps"]`. */
export type FloatingToc = {
  Props: FloatingTocRootProps;
  RootProps: FloatingTocRootProps;
  TriggerProps: FloatingTocTriggerProps;
  BarProps: FloatingTocBarProps;
  ContentProps: FloatingTocContentProps;
  ItemProps: FloatingTocItemProps;
};

export {
  FloatingTocRoot,
  FloatingTocTrigger,
  FloatingTocBar,
  FloatingTocContent,
  FloatingTocItem,
} from "./floating-toc.tsx";
export type {
  FloatingTocRootProps,
  FloatingTocRootProps as FloatingTocProps,
  FloatingTocTriggerProps,
  FloatingTocBarProps,
  FloatingTocContentProps,
  FloatingTocItemProps,
} from "./floating-toc.tsx";

export { floatingTocVariants } from "../../../styles/src/components/floating-toc/index.ts";

export type { FloatingTocVariants } from "../../../styles/src/components/floating-toc/index.ts";
