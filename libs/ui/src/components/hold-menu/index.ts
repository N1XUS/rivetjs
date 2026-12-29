import {
  HoldMenuArea,
  HoldMenuButton,
  HoldMenuItem,
  HoldMenuMenu,
  HoldMenuRoot,
  HoldMenuTrigger,
} from "./hold-menu.tsx";
import type {
  HoldMenuAreaProps,
  HoldMenuButtonProps,
  HoldMenuItemProps,
  HoldMenuMenuProps,
  HoldMenuRootProps,
  HoldMenuTriggerProps,
} from "./hold-menu.tsx";

/** Hold an item: it lifts out of its place and drops a menu. */
export const HoldMenu = Object.assign(HoldMenuRoot, {
  Root: HoldMenuRoot,
  Trigger: HoldMenuTrigger,
  Area: HoldMenuArea,
  Button: HoldMenuButton,
  Menu: HoldMenuMenu,
  Item: HoldMenuItem,
});

/** The props of all parts by name, such as `HoldMenu["ItemProps"]`. */
export type HoldMenu = {
  Props: HoldMenuRootProps;
  RootProps: HoldMenuRootProps;
  TriggerProps: HoldMenuTriggerProps;
  AreaProps: HoldMenuAreaProps;
  ButtonProps: HoldMenuButtonProps;
  MenuProps: HoldMenuMenuProps;
  ItemProps: HoldMenuItemProps;
};

export * from "./hold-menu.tsx";
export type { HoldMenuRootProps as HoldMenuProps } from "./hold-menu.tsx";
export { holdMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";
export type { HoldMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";
