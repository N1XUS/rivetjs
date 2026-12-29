import {
  HoldFanArea,
  HoldFanButton,
  HoldFanItem,
  HoldFanMenu,
  HoldFanRoot,
  HoldFanTrigger,
} from "./hold-fan.tsx";
import type {
  HoldFanAreaProps,
  HoldFanButtonProps,
  HoldFanItemProps,
  HoldFanMenuProps,
  HoldFanRootProps,
  HoldFanTriggerProps,
} from "./hold-fan.tsx";

/** Three to five actions that open around the finger when an item is held. */
export const HoldFan = Object.assign(HoldFanRoot, {
  Root: HoldFanRoot,
  Trigger: HoldFanTrigger,
  Area: HoldFanArea,
  Button: HoldFanButton,
  Menu: HoldFanMenu,
  Item: HoldFanItem,
});

/** The props of all parts by name, such as `HoldFan["ItemProps"]`. */
export type HoldFan = {
  Props: HoldFanRootProps;
  RootProps: HoldFanRootProps;
  TriggerProps: HoldFanTriggerProps;
  AreaProps: HoldFanAreaProps;
  ButtonProps: HoldFanButtonProps;
  MenuProps: HoldFanMenuProps;
  ItemProps: HoldFanItemProps;
};

export {
  HoldFanRoot,
  HoldFanTrigger,
  HoldFanArea,
  HoldFanButton,
  HoldFanMenu,
  HoldFanItem,
  useHoldFan,
} from "./hold-fan.tsx";
export type {
  HoldFanRootProps,
  HoldFanRootProps as HoldFanProps,
  HoldFanTriggerProps,
  HoldFanAreaProps,
  HoldFanButtonProps,
  HoldFanMenuProps,
  HoldFanItemProps,
  HoldFanState,
} from "./hold-fan.tsx";

export { holdFanVariants } from "../../../styles/src/components/hold-fan/index.ts";

export type { HoldFanVariants } from "../../../styles/src/components/hold-fan/index.ts";
