import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import type { Color } from "@rivetjs/cdk/color";
import { ColorSwatchContext } from "@rivetjs/cdk/color-swatch";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CellColorPickerVariants } from "../../../styles/src/components/cell-color-picker/index.ts";
import { cellColorPickerVariants } from "../../../styles/src/components/cell-color-picker/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ColorPickerPopover, ColorPickerRoot } from "../color-picker/color-picker.tsx";
import type { ColorPickerPopoverProps, ColorPickerRootProps } from "../color-picker/color-picker.tsx";
import { ColorSwatchRoot } from "../color-swatch/color-swatch.tsx";
import type { ColorSwatchRootProps } from "../color-swatch/color-swatch.tsx";

/** What the cell shares with the parts inside. */
interface CellColorPickerContext {
  /** A grey cell for the page, or one in the color of a card (`secondary`) for a grey container. */
  variant?: CellColorPickerVariants["variant"];
  /** Keeps people from opening the panel. */
  isDisabled?: boolean;
}

/** Connects the cell with the parts inside. */
const CellColorPickerContext = createContext<CellColorPickerContext>({});

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof cellColorPickerVariants>;
const SLOTS: Record<string, Slots> = {};
/** The classes of all parts for one variant, made once. */
const slotsFor = (variant: CellColorPickerVariants["variant"]): Slots =>
  (SLOTS[String(variant)] ??= cellColorPickerVariants({ variant }));

/** Props of the cell that opens a panel to pick a color. */
interface CellColorPickerRootProps extends ColorPickerRootProps, CellColorPickerVariants {
  /** Keeps people from opening the panel. The color stays visible in the cell. */
  isDisabled?: boolean;
}

/**
 * The cell of a settings list. It holds the color for the value, the swatch and the controls in the panel.
 */
const CellColorPickerRoot = (props: CellColorPickerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "variant", "isDisabled"]);
  const value: CellColorPickerContext = {
    /** Read again on every use, as the prop is live. */
    get variant() {
      return local.variant;
    },
    /** Read again on every use, as the prop is live. */
    get isDisabled() {
      return local.isDisabled;
    },
  };
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <ColorPickerRoot
      {...(rest as ColorPickerRootProps)}
      class={slotsFor(local.variant).base({ class: local.class })}
    >
      {local.children}
    </ColorPickerRoot>
  );
  return (
    <Provider token={CellColorPickerContext} value={value}>
      {content()}
    </Provider>
  );
};

/** Props of the button that is the whole cell. */
interface CellColorPickerTriggerProps extends ButtonPrimitiveProps {
  /** What stands in the cell: label, value and swatch. */
  children?: Content;
}

/** The whole cell as one button. A press opens the panel. */
const CellColorPickerTrigger = (props: CellColorPickerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useContext(CellColorPickerContext);
  const cls = composeTwRenderProps(local.class as never, slotsFor(context.variant).trigger()) as
    string | ((values: ButtonRenderProps) => string);
  return (
    <ButtonPrimitive
      data-slot="cell-color-picker-trigger"
      isDisabled={context.isDisabled}
      {...(rest as object)}
      class={cls as never}
    >
      {local.children as never}
    </ButtonPrimitive>
  );
};

/** Props of the texts in the cell, each a `span`. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the text says. The value writes its own. */
  children?: Content;
};

/** The text at the start of the cell that says what the color is for. */
const CellColorPickerLabel = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useContext(CellColorPickerContext);
  return (
    <span
      class={composeSlotClassName(slotsFor(context.variant).label, local.class)}
      data-slot="cell-color-picker-label"
      {...rest}
    >
      {local.children}
    </span>
  );
};

/** The picked color as a hex value, such as `#3B82F6`. Nothing outside of a color picker. */
const CellColorPickerValueDisplay = (props: Omit<SpanProps, "children">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellColorPickerContext);
  const swatch = useContext(ColorSwatchContext) as {
    /** The color that is picked now. */
    color?: () => Color;
  } | null;
  /** The picked color in capital letters, empty when there is none. */
  const hex = () => swatch?.color?.().toString("hex").toUpperCase() ?? "";
  return (
    <span
      class={composeSlotClassName(slotsFor(context.variant).valueDisplay, local.class)}
      data-slot="cell-color-picker-value-display"
      {...rest}
    >
      {hex()}
    </span>
  );
};

/** A small sample of the picked color at the end of the cell. */
const CellColorPickerSwatch = (props: ColorSwatchRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "size"]);
  const context = useContext(CellColorPickerContext);
  const cls = composeTwRenderProps(local.class as never, slotsFor(context.variant).swatch());
  return (
    <ColorSwatchRoot
      data-slot="cell-color-picker-swatch"
      size={local.size ?? "sm"}
      {...(rest as object)}
      class={cls as never}
    />
  );
};

/**
 * The panel with the controls for the color. It opens under the end of the cell, unless `placement` says
 * otherwise.
 */
const CellColorPickerPopover = (props: ColorPickerPopoverProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "placement", "children"]);
  const context = useContext(CellColorPickerContext);
  return (
    <ColorPickerPopover
      {...(rest as object)}
      class={composeTwRenderProps(local.class as never, slotsFor(context.variant).popover()) as never}
      placement={local.placement ?? "bottom end"}
    >
      {local.children}
    </ColorPickerPopover>
  );
};

export {
  CellColorPickerRoot,
  CellColorPickerTrigger,
  CellColorPickerLabel,
  CellColorPickerValueDisplay,
  CellColorPickerSwatch,
  CellColorPickerPopover,
};
export type { CellColorPickerRootProps, CellColorPickerTriggerProps, SpanProps as CellColorPickerSpanProps };
