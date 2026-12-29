import { CellSwitchControl, CellSwitchLabel, CellSwitchRoot, CellSwitchTrigger } from "./cell-switch.tsx";
import type {
  CellSwitchControlProps,
  CellSwitchLabelProps,
  CellSwitchRootProps,
  CellSwitchTriggerProps,
} from "./cell-switch.tsx";

/** A cell of a settings list with a switch: the label at the start, the switch at the end. */
export const CellSwitch = Object.assign(CellSwitchRoot, {
  Root: CellSwitchRoot,
  Trigger: CellSwitchTrigger,
  Label: CellSwitchLabel,
  Control: CellSwitchControl,
});

/** The props of all parts by name, such as `CellSwitch["LabelProps"]`. */
export type CellSwitch = {
  Props: CellSwitchRootProps;
  RootProps: CellSwitchRootProps;
  TriggerProps: CellSwitchTriggerProps;
  LabelProps: CellSwitchLabelProps;
  ControlProps: CellSwitchControlProps;
};

export { CellSwitchRoot, CellSwitchTrigger, CellSwitchLabel, CellSwitchControl } from "./cell-switch.tsx";
export type {
  CellSwitchRootProps,
  CellSwitchRootProps as CellSwitchProps,
  CellSwitchTriggerProps,
  CellSwitchLabelProps,
  CellSwitchControlProps,
} from "./cell-switch.tsx";

export { cellSwitchVariants } from "../../../styles/src/components/cell-switch/index.ts";

export type { CellSwitchVariants } from "../../../styles/src/components/cell-switch/index.ts";
