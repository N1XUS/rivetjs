// Ported from HeroUI v3.2.6 packages/react/src/components/color-picker/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColorPickerPopover, ColorPickerRoot, ColorPickerTrigger } from "./color-picker.tsx";
import type {
  ColorPickerPopoverProps,
  ColorPickerRootProps,
  ColorPickerTriggerProps,
} from "./color-picker.tsx";

/** A button that opens a panel in which a color is picked. The controls in the panel are yours to choose. */
export const ColorPicker = Object.assign(ColorPickerRoot, {
  Root: ColorPickerRoot,
  Trigger: ColorPickerTrigger,
  Popover: ColorPickerPopover,
});

/** The props of all parts by name, such as `ColorPicker["PopoverProps"]`. */
export type ColorPicker = {
  Props: ColorPickerRootProps;
  RootProps: ColorPickerRootProps;
  TriggerProps: ColorPickerTriggerProps;
  PopoverProps: ColorPickerPopoverProps;
};

export { ColorPickerRoot, ColorPickerTrigger, ColorPickerPopover };

export type {
  ColorPickerRootProps,
  ColorPickerRootProps as ColorPickerProps,
  ColorPickerTriggerProps,
  ColorPickerPopoverProps,
} from "./color-picker.tsx";

export { colorPickerVariants } from "../../../styles/src/components/color-picker/index.ts";

export type { ColorPickerVariants } from "../../../styles/src/components/color-picker/index.ts";
