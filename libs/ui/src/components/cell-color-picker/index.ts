import {
  CellColorPickerLabel,
  CellColorPickerPopover,
  CellColorPickerRoot,
  CellColorPickerSwatch,
  CellColorPickerTrigger,
  CellColorPickerValueDisplay,
} from "./cell-color-picker.tsx";
import type {
  CellColorPickerRootProps,
  CellColorPickerSpanProps,
  CellColorPickerTriggerProps,
} from "./cell-color-picker.tsx";

/** A cell of a settings list that shows a color and opens a panel to pick another one. */
export const CellColorPicker = Object.assign(CellColorPickerRoot, {
  Root: CellColorPickerRoot,
  Trigger: CellColorPickerTrigger,
  Label: CellColorPickerLabel,
  ValueDisplay: CellColorPickerValueDisplay,
  Swatch: CellColorPickerSwatch,
  Popover: CellColorPickerPopover,
});

/** The props of all parts by name, such as `CellColorPicker["TriggerProps"]`. */
export type CellColorPicker = {
  Props: CellColorPickerRootProps;
  RootProps: CellColorPickerRootProps;
  TriggerProps: CellColorPickerTriggerProps;
  SpanProps: CellColorPickerSpanProps;
};

export {
  CellColorPickerRoot,
  CellColorPickerTrigger,
  CellColorPickerLabel,
  CellColorPickerValueDisplay,
  CellColorPickerSwatch,
  CellColorPickerPopover,
} from "./cell-color-picker.tsx";
export type {
  CellColorPickerRootProps,
  CellColorPickerRootProps as CellColorPickerProps,
  CellColorPickerTriggerProps,
  CellColorPickerSpanProps,
} from "./cell-color-picker.tsx";

export { cellColorPickerVariants } from "../../../styles/src/components/cell-color-picker/index.ts";

export type { CellColorPickerVariants } from "../../../styles/src/components/cell-color-picker/index.ts";
