import { HoldMenuItem, HoldMenuMenu, HoldMenuRoot, HoldMenuTrigger } from "./hold-menu.tsx";
import type { HoldMenuItemProps, HoldMenuMenuProps, HoldMenuRootProps, HoldMenuTriggerProps } from "./hold-menu.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const HoldMenu = Object.assign(HoldMenuRoot, {
  Root: HoldMenuRoot,
  Trigger: HoldMenuTrigger,
  Menu: HoldMenuMenu,
  Item: HoldMenuItem,
});

export type HoldMenu = {
  Props: HoldMenuRootProps;
  RootProps: HoldMenuRootProps;
  TriggerProps: HoldMenuTriggerProps;
  MenuProps: HoldMenuMenuProps;
  ItemProps: HoldMenuItemProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { HoldMenuRoot, HoldMenuTrigger, HoldMenuMenu, HoldMenuItem } from "./hold-menu.tsx";
export type { HoldMenuRootProps, HoldMenuRootProps as HoldMenuProps, HoldMenuTriggerProps, HoldMenuMenuProps, HoldMenuItemProps } from "./hold-menu.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { holdMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";

export type { HoldMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";
