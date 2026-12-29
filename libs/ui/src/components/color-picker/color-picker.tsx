// Ported from HeroUI v3.2.6 packages/react/src/components/color-picker/color-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { ColorPicker as ColorPickerPrimitive } from "@rivetjs/cdk/color-picker";
import type { ColorPickerProps as ColorPickerPrimitiveProps } from "@rivetjs/cdk/color-picker";
import { DialogTrigger as DialogTriggerPrimitive } from "@rivetjs/cdk/dialog";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ColorPickerVariants } from "../../../styles/src/components/color-picker/index.ts";
import { colorPickerVariants } from "../../../styles/src/components/color-picker/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { colorProps } from "../../utils/color-value.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { portalTheme } from "../../utils/portal-theme.ts";

/** What the picker shares with its trigger and its panel. */
type ColorPickerContext = {
  /** Set inside of a `ColorPicker`: parts outside of one take only the classes of the app. */
  inPicker?: boolean;
};

/** Connects the picker with the parts inside. */
const ColorPickerContext = createContext<ColorPickerContext>({});

/** The functions that give the class of each part. */
type ColorPickerSlots = ReturnType<typeof colorPickerVariants>;
let SLOTS: ColorPickerSlots | undefined;
/** The classes of all parts, made once for every picker on the page. */
const rootSlots = (): ColorPickerSlots => (SLOTS ??= colorPickerVariants());
/** The classes for a part, `undefined` outside of a `ColorPicker`. */
const slotsOf = (context: ColorPickerContext): ColorPickerSlots | undefined =>
  context.inPicker ? rootSlots() : undefined;

const ROOT_CONTEXT: ColorPickerContext = { inPicker: true };
/** The panel is a surface of its own, whatever the picker stands on. */
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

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
    <Provider token={ColorPickerContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of the button that opens the panel. */
interface ColorPickerTriggerProps extends ButtonPrimitiveProps {}

/** The button that opens the panel, mostly with a swatch and a label in it. */
const ColorPickerTrigger = (props: ColorPickerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ColorPickerContext);
  const trigger = slotsOf(context)?.trigger();
  /** The class of the trigger, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, trigger);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <ButtonPrimitive class={cls as never} data-slot="color-picker-trigger" {...(rest as object)}>
      {local.children as Content}
    </ButtonPrimitive>
  );
};

/** Props of the panel with the controls for the color. */
interface ColorPickerPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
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
const ColorPickerPopover = (props: ColorPickerPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(ColorPickerContext);
  const popover = slotsOf(context)?.popover();
  /** The class of the panel, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, popover) as string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <PopoverPrimitive
      shouldPush
      {...(rest as object)}
      class={cls as never}
      data-slot="color-picker-popover"
      motion={local.isAnimated === false ? undefined : attachPanelMotion}
      placement={local.placement ?? "bottom left"}
    >
      {local.children}
    </PopoverPrimitive>
  );

  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      {content()}
    </Provider>
  );
};

export { ColorPickerRoot, ColorPickerTrigger, ColorPickerPopover };

export type { ColorPickerRootProps, ColorPickerTriggerProps, ColorPickerPopoverProps };
