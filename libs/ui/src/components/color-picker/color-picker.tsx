// Ported from HeroUI v3.2.6 packages/react/src/components/color-picker/color-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { ColorPicker as ColorPickerPrimitive } from "@rivetjs/cdk/color-picker";
import type { ColorPickerProps as ColorPickerPrimitiveProps } from "@rivetjs/cdk/color-picker";
import { DialogTrigger as DialogTriggerPrimitive } from "@rivetjs/cdk/dialog";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ColorPickerVariants } from "../../../styles/src/components/color-picker/index.ts";
import { colorPickerVariants } from "../../../styles/src/components/color-picker/index.ts";
import { colorProps } from "../../utils/color-value.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { Picker, PickerPanelProps } from "../../utils/picker-parts.tsx";
import { PickerContext, pickerPanel, pickerTrigger } from "../../utils/picker-parts.tsx";

/** The functions that give the class of each part. */
type ColorPickerSlots = ReturnType<typeof colorPickerVariants>;
let SLOTS: ColorPickerSlots | undefined;
/** The classes of all parts, made once for every picker on the page. */
const rootSlots = (): ColorPickerSlots => (SLOTS ??= colorPickerVariants());
/** What every `ColorPicker` shares, the same for all because it has no choices. */
const PICKER: Picker = { slots: rootSlots };

/** Props of the picker, which holds the color for all controls inside. */
interface ColorPickerRootProps extends Omit<ColorPickerPrimitiveProps, "children">, ColorPickerVariants {
  /** Added to our classes of the wrapper, and wins over them. */
  class?: string;
  /** The trigger and the popover with the controls for the color. */
  children: Content;
}

/** Holds one color for everything inside: areas, sliders, fields and swatches all show it and change it. */
const ColorPickerRoot = (props: ColorPickerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "value", "defaultValue"]);
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <ColorPickerPrimitive {...(rest as object)} {...colorProps(local, ["value", "defaultValue"])}>
      <DialogTriggerPrimitive>
        <div class={composeSlotClassName(rootSlots().base, local.class)} data-slot="color-picker">
          {local.children}
        </div>
      </DialogTriggerPrimitive>
    </ColorPickerPrimitive>
  );

  return (
    <Provider token={PickerContext} value={PICKER}>
      {content()}
    </Provider>
  );
};

/** Props of the button that opens the panel. */
interface ColorPickerTriggerProps extends ButtonPrimitiveProps {}

/** The button that opens the panel, mostly with a swatch and a label in it. */
const ColorPickerTrigger: (props: ColorPickerTriggerProps) => JSX.Element =
  pickerTrigger("color-picker-trigger");

/** Props of the panel with the controls for the color. */
interface ColorPickerPopoverProps extends PickerPanelProps {
  /** The controls for the color: an area, sliders, a field, swatches to pick from. */
  children: Content;
  /**
   * The panel comes out of the trigger and goes back into it. `false`: a short fade, as styles alone can do it. Read once.
   * @default true
   */
  isAnimated?: boolean;
}

/**
 * The panel with the controls for the color. It opens under the trigger, at the left, unless `placement` says
 * otherwise.
 */
const ColorPickerPopover: (props: ColorPickerPopoverProps) => JSX.Element = pickerPanel({
  dataSlot: "color-picker-popover",
  motion: attachPanelMotion,
  placement: "bottom left",
});

export { ColorPickerRoot, ColorPickerTrigger, ColorPickerPopover };

export type { ColorPickerRootProps, ColorPickerTriggerProps, ColorPickerPopoverProps };
