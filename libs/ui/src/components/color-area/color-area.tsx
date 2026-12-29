// Ported from HeroUI v3.2.6 packages/react/src/components/color-area/color-area.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  ColorArea as ColorAreaPrimitive,
  ColorAreaLine as ColorAreaLinePrimitive,
} from "@rivetjs/cdk/color-area";
import type {
  ColorAreaLineProps,
  ColorAreaProps as ColorAreaPrimitiveProps,
  ColorAreaRenderProps,
} from "@rivetjs/cdk/color-area";
import { ColorThumb as ColorThumbPrimitive } from "@rivetjs/cdk/color-thumb";
import type {
  ColorThumbProps as ColorThumbPrimitiveProps,
  ColorThumbRenderProps,
} from "@rivetjs/cdk/color-thumb";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ColorAreaVariants } from "../../../styles/src/components/color-area/index.ts";
import { colorAreaVariants } from "../../../styles/src/components/color-area/index.ts";
import { colorProps } from "../../utils/color-value.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** A style as an object, the way our parts write it. */
type StyleObject = Record<string, string | number | undefined>;

/** What the area shares with its dots and the line between them. */
interface ColorAreaContext {
  /** Set inside of a `ColorArea`: parts outside of one take only the classes of the app. */
  inArea?: true;
  /** Lays a grid of small dots over the colors, to help with aiming. @default false */
  showDots?: boolean;
}

/** Connects the area with the parts inside. */
const ColorAreaContext = createContext<ColorAreaContext>({});

/** The functions that give the class of each part. */
type ColorAreaSlots = ReturnType<typeof colorAreaVariants>;

/** The classes that were already made, by `showDots`. */
const SLOTS: Record<string, ColorAreaSlots> = {};
/** The classes of all parts, with or without the grid of dots, made once. */
const slotsFor = (showDots: boolean | undefined): ColorAreaSlots =>
  (SLOTS[String(!!showDots)] ??= colorAreaVariants({ showDots }));

/** Props of the field of colors, with a channel on each of its two axes. */
interface ColorAreaRootProps extends ColorAreaPrimitiveProps, ColorAreaVariants {}

/**
 * The field of colors: sideways changes one channel, up and down another. It holds the dot that is dragged.
 */
const ColorAreaRoot = (props: ColorAreaRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "showDots", "style", "value", "defaultValue"]);
  const isLive = hasLiveProp(local, ["showDots"]);
  const contextValue: ColorAreaContext = isLive
    ? {
        inArea: true,
        /** Read again on every use, as the prop is live. */
        get showDots() {
          return local.showDots;
        },
      }
    : { inArea: true, showDots: local.showDots };
  /** The class of the area, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsFor(local.showDots).base());
  const cls =
    isLive || hasLiveProp(local, ["class"])
      ? (values: ColorAreaRenderProps) => renderClass(classOf(), values)
      : classOf();
  const style = local.style;
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <ColorAreaPrimitive
      {...(rest as object)}
      {...colorProps(local, ["value", "defaultValue"])}
      class={cls as never}
      data-slot="color-area"
      style={(
        renderProps: ColorAreaRenderProps & {
          /** The style of the area with its colors, before ours is added. */
          defaultStyle: StyleObject;
        },
      ) => {
        const userStyle =
          typeof style === "function" ? (style as (v: unknown) => StyleObject)(renderProps) : style;
        return {
          "--color-area-background": renderProps.defaultStyle.background,
          ...(userStyle as StyleObject),
        };
      }}
    >
      {local.children as Content}
    </ColorAreaPrimitive>
  );

  return (
    <Provider token={ColorAreaContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the dot that is dragged over the colors. */
interface ColorAreaThumbProps extends ColorThumbPrimitiveProps {}

/**
 * The dot that is dragged over the colors, filled with the one below it. For `values` put one with an `index`
 * for each color.
 */
const ColorAreaThumb = (props: ColorAreaThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const context = useContext(ColorAreaContext);
  /** The class of the dot, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      context.inArea ? slotsFor(context.showDots).thumb() : undefined,
    );
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["showDots"])
      ? (values: ColorThumbRenderProps) => renderClass(classOf(), values)
      : classOf();
  const style = local.style;

  return (
    <ColorThumbPrimitive
      class={cls as never}
      data-slot="color-area-thumb"
      style={(
        renderProps: ColorThumbRenderProps & {
          /** The place and the color of the dot, before our style is added. */
          defaultStyle: StyleObject;
        },
      ) => {
        const userStyle =
          typeof style === "function" ? (style as (v: unknown) => StyleObject)(renderProps) : style;
        return {
          "--color-area-thumb-color": renderProps.defaultStyle.backgroundColor,
          ...(userStyle as StyleObject),
        };
      }}
      {...(rest as object)}
    />
  );
};

/** The line through the dots of an area with `values`, in the order of the list. Put it before the dots. */
const ColorAreaLine = (props: ColorAreaLineProps): JSX.Element => {
  const context = useContext(ColorAreaContext);
  return (
    <ColorAreaLinePrimitive
      class={composeTwRenderProps(props.class as never, slotsFor(context.showDots).line()) as string}
    />
  );
};

export { ColorAreaLine, ColorAreaRoot, ColorAreaThumb };

export type { ColorAreaLineProps, ColorAreaRootProps, ColorAreaThumbProps };
