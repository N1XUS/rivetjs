// Ported from HeroUI v3.2.6 packages/react/src/components/color-swatch-picker/color-swatch-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColorSwatch as ColorSwatchPrimitive } from "@rivetjs/cdk/color-swatch";
import type {
  ColorSwatchProps as ColorSwatchPrimitiveProps,
  ColorSwatchRenderProps,
} from "@rivetjs/cdk/color-swatch";
import {
  ColorSwatchPicker as ColorSwatchPickerPrimitive,
  ColorSwatchPickerItem as ColorSwatchPickerItemPrimitive,
} from "@rivetjs/cdk/color-swatch-picker";
import type {
  ColorSwatchPickerItemProps as ColorSwatchPickerItemPrimitiveProps,
  ColorSwatchPickerItemRenderProps,
  ColorSwatchPickerProps as ColorSwatchPickerPrimitiveProps,
  ColorSwatchPickerRenderProps,
} from "@rivetjs/cdk/color-swatch-picker";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { Check } from "lucide";

import type { ColorSwatchPickerVariants } from "../../../styles/src/components/color-swatch-picker/index.ts";
import { colorSwatchPickerVariants } from "../../../styles/src/components/color-swatch-picker/index.ts";
import { colorProps } from "../../utils/color-value.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `ColorSwatchPicker`. */
interface ColorSwatchPickerContext {
  /** Set inside of a picker: parts outside of one take only the classes of the app. */
  inPicker?: true;
  /** Swatches side by side, or one below the other. */
  layout?: ColorSwatchPickerVariants["layout"];
  /** How large a swatch is, from `xs` to `xl`. */
  size?: ColorSwatchPickerVariants["size"];
  /** The shape of a swatch: `circle` or `square`. */
  variant?: ColorSwatchPickerVariants["variant"];
}

/** Connects the root with the swatches inside. */
const ColorSwatchPickerContext = createContext<ColorSwatchPickerContext>({});

/** The functions that give the class of each part. */
type ColorSwatchPickerSlots = ReturnType<typeof colorSwatchPickerVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, ColorSwatchPickerSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (
  layout: ColorSwatchPickerVariants["layout"],
  size: ColorSwatchPickerVariants["size"],
  variant: ColorSwatchPickerVariants["variant"],
): ColorSwatchPickerSlots =>
  (SLOTS[`${layout}|${size}|${variant}`] ??= colorSwatchPickerVariants({ layout, size, variant }));

/** Gives a part its classes, or `undefined` when it stands outside of a `ColorSwatchPicker`. */
const slotsOf = (context: ColorSwatchPickerContext): ColorSwatchPickerSlots | undefined =>
  context.inPicker ? slotsFor(context.layout, context.size, context.variant) : undefined;

/** What one choice shares with the mark inside it. */
interface ColorSwatchPickerItemContext {
  /** The colour of the choice, and whether it is chosen, hovered or pressed. */
  state?: ColorSwatchPickerItemRenderProps;
}

/** Connects one choice with the mark inside it. */
const ColorSwatchPickerItemContext = createContext<ColorSwatchPickerItemContext>({});

/** Props of the whole picker: the chosen colour, and size, shape and layout of the swatches. */
interface ColorSwatchPickerRootProps extends ColorSwatchPickerPrimitiveProps, ColorSwatchPickerVariants {}

/** A list of colours to choose one from. The chosen one has a check mark. */
const ColorSwatchPickerRoot = (props: ColorSwatchPickerRootProps): JSX.Element => {
  // `layout` only picks the look. The keys always go through the swatches as through a grid.
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "layout",
    "size",
    "variant",
    "value",
    "defaultValue",
  ]);
  const isLive = hasLiveProp(local, ["layout", "size", "variant"]);
  const contextValue: ColorSwatchPickerContext = isLive
    ? {
        inPicker: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get layout() {
          return local.layout;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get size() {
          return local.size;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
      }
    : { inPicker: true, layout: local.layout, size: local.size, variant: local.variant };
  /** The class of the picker, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsFor(local.layout, local.size, local.variant).base());
  const cls =
    isLive || hasLiveProp(local, ["class"])
      ? (values: ColorSwatchPickerRenderProps) => renderClass(classOf(), values)
      : classOf();
  /** The picker with its swatches, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <ColorSwatchPickerPrimitive
      data-slot="color-swatch-picker"
      {...(rest as object)}
      {...colorProps(local, ["value", "defaultValue"])}
      class={cls as never}
    >
      {local.children as Content}
    </ColorSwatchPickerPrimitive>
  );

  return (
    <Provider token={ColorSwatchPickerContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of one choice: its `color`, and whether it can be chosen. */
interface ColorSwatchPickerItemProps extends ColorSwatchPickerItemPrimitiveProps {}

/** One colour that can be chosen. Swatch and mark stand in it. */
const ColorSwatchPickerItem = (props: ColorSwatchPickerItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color", "style"]);
  const context = useContext(ColorSwatchPickerContext);
  /** The class of this part, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(context)?.item());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["layout", "size", "variant"])
      ? (values: ColorSwatchPickerItemRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <ColorSwatchPickerItemPrimitive
      data-slot="color-swatch-picker-item"
      {...(rest as object)}
      {...(colorProps(local, ["color"]) as Pick<ColorSwatchPickerItemPrimitiveProps, "color">)}
      class={cls as never}
      style={(renderProps: ColorSwatchPickerItemRenderProps) => ({
        ...styleOf(typeof local.style === "function" ? local.style(renderProps as never) : local.style),
        "--color-swatch-current": renderProps.color().toString("css"),
      })}
    >
      {(renderProps: ColorSwatchPickerItemRenderProps) => (
        <Provider token={ColorSwatchPickerItemContext} value={{ state: renderProps }}>
          {renderChildren(local.children, renderProps)}
        </Provider>
      )}
    </ColorSwatchPickerItemPrimitive>
  );
};

/** Props of the coloured shape. Without `color` it takes the one of its item. */
interface ColorSwatchPickerSwatchProps extends ColorSwatchPrimitiveProps {}

/** The coloured shape of one choice. */
const ColorSwatchPickerSwatch = (props: ColorSwatchPickerSwatchProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "color"]);
  const context = useContext(ColorSwatchPickerContext);
  /** The class of this part, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(context)?.swatch());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["layout", "size", "variant"])
      ? (values: ColorSwatchRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <ColorSwatchPrimitive
      class={cls as never}
      data-slot="color-swatch-picker-swatch"
      {...(rest as object)}
      {...colorProps(local, ["color"])}
    />
  );
};

/** Props of our own for the mark on the chosen colour. */
interface ColorSwatchPickerIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** A mark of yours in place of the check mark. A function gets the state of the choice. @default a check mark */
  children?: Content | ((props: ColorSwatchPickerItemRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the mark, together with everything a `span` takes. */
type ColorSwatchPickerIndicatorSpanProps = ColorSwatchPickerIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof ColorSwatchPickerIndicatorProps>;

/** How bright a colour looks, from 0 for black to 1 for white. The eye sees green as the brightest and blue as the darkest. */
function getColorLuminance(color: ReturnType<ColorSwatchPickerItemRenderProps["color"]>): number {
  const r = color.getChannelValue("red");
  const g = color.getChannelValue("green");
  const b = color.getChannelValue("blue");
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** Whether a mark on this colour has to be dark to be seen. */
const isLightColor = (state: ColorSwatchPickerItemRenderProps | undefined): boolean =>
  !!state?.color && getColorLuminance(state.color()) > 0.5;

// No choice of the element here: TypeScript cannot join a function child with it (TS2590).
/** The mark on the chosen colour: white on dark colours, black on light ones. */
const ColorSwatchPickerIndicator = (props: ColorSwatchPickerIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ColorSwatchPickerContext);
  const item = useContext(ColorSwatchPickerItemContext);
  const state = item.state;

  /** The mark of the app, what its function gives for this choice, or our check mark. */
  const content = () => {
    if (typeof local.children === "function" && !isSlot(local.children))
      return (local.children as (v: ColorSwatchPickerItemRenderProps) => Content)(
        state ?? ({} as ColorSwatchPickerItemRenderProps),
      );
    if (local.children) return local.children as Content;
    return (
      <Icon icon={Check} aria-hidden="true" data-slot="color-swatch-picker-checkmark" role="presentation" />
    );
  };

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      data-light-color={() => (isLightColor(state) ? "true" : undefined)}
      data-slot="color-swatch-picker-indicator"
      {...rest}
    >
      {content()}
    </dom.span>
  );
};

export { ColorSwatchPickerRoot, ColorSwatchPickerItem, ColorSwatchPickerSwatch, ColorSwatchPickerIndicator };

export type {
  ColorSwatchPickerRootProps,
  ColorSwatchPickerItemProps,
  ColorSwatchPickerSwatchProps,
  ColorSwatchPickerIndicatorProps,
  ColorSwatchPickerIndicatorSpanProps,
};
