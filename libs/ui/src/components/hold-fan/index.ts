import { HoldFanItem, HoldFanMenu, HoldFanRoot, HoldFanTrigger } from "./hold-fan.tsx";
import type { HoldFanItemProps, HoldFanMenuProps, HoldFanRootProps, HoldFanTriggerProps } from "./hold-fan.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const HoldFan = Object.assign(HoldFanRoot, {
  Root: HoldFanRoot,
  Trigger: HoldFanTrigger,
  Menu: HoldFanMenu,
  Item: HoldFanItem,
});

export type HoldFan = {
  Props: HoldFanRootProps;
  RootProps: HoldFanRootProps;
  TriggerProps: HoldFanTriggerProps;
  MenuProps: HoldFanMenuProps;
  ItemProps: HoldFanItemProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { HoldFanRoot, HoldFanTrigger, HoldFanMenu, HoldFanItem } from "./hold-fan.tsx";
export type { HoldFanRootProps, HoldFanRootProps as HoldFanProps, HoldFanTriggerProps, HoldFanMenuProps, HoldFanItemProps } from "./hold-fan.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { holdFanVariants } from "../../../styles/src/components/hold-fan/index.ts";

export type { HoldFanVariants } from "../../../styles/src/components/hold-fan/index.ts";
