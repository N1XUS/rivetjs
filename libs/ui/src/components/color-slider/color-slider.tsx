// Ported from HeroUI v3.2.6 packages/react/src/components/color-slider/color-slider.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColorSlider as ColorSliderPrimitive, ColorSliderStateContext } from "@rivetjs/cdk/color-slider";
import type {
  ColorSliderProps as ColorSliderPrimitiveProps,
  ColorSliderRenderProps,
} from "@rivetjs/cdk/color-slider";
import { ColorThumb as ColorThumbPrimitive } from "@rivetjs/cdk/color-thumb";
import type {
  ColorThumbProps as ColorThumbPrimitiveProps,
  ColorThumbRenderProps,
} from "@rivetjs/cdk/color-thumb";
import { getDisplayColor, getThumbValueLabel } from "@rivetjs/cdk/color";
import type { ColorChannel, ColorSliderState, ColorSpace } from "@rivetjs/cdk/color";
import {
  sliderMotion,
  SliderOutput as SliderOutputPrimitive,
  SliderTrack as SliderTrackPrimitive,
} from "@rivetjs/cdk/slider";
import type {
  SliderOutputProps as SliderOutputPrimitiveProps,
  SliderRenderProps,
  SliderTrackProps as SliderTrackPrimitiveProps,
  SliderTrackRenderProps,
} from "@rivetjs/cdk/slider";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { DEV } from "#dev";

import type { ColorSliderVariants } from "../../../styles/src/components/color-slider/index.ts";
import { colorSliderVariants } from "../../../styles/src/components/color-slider/index.ts";
import { colorProps } from "../../utils/color-value.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** A style as an object, the way our parts write it. */
type StyleObject = Record<string, string | number | undefined>;

/** What a slider can change in a color of the space `hsl`. */
type HSLChannel = "hue" | "saturation" | "lightness" | "alpha";
/** What a slider can change in a color of the space `hsb`. */
type HSBChannel = "hue" | "saturation" | "brightness" | "alpha";
/** What a slider can change in a color of the space `rgb`. */
type RGBChannel = "red" | "green" | "blue" | "alpha";
/** The channels that both `hsl` and `hsb` have, and `rgb` does not. */
type HSLHSBSharedChannel = "hue" | "saturation";
/** How opaque the color is, a channel that every space has. */
type AlphaChannel = "alpha";

/**
 * A channel together with the spaces that have it, so that TypeScript refuses `channel="red"` with
 * `colorSpace="hsl"`.
 */
type ColorSliderChannelProps =
  | {
      /** The one part of the color that this slider changes. */
      channel: HSLChannel;
      /** The space the channel belongs to, needed when the color is written in another one. */
      colorSpace?: "hsl";
    }
  | {
      /** The one part of the color that this slider changes. */
      channel: HSBChannel;
      /** The space the channel belongs to, needed when the color is written in another one. */
      colorSpace?: "hsb";
    }
  | {
      /** The one part of the color that this slider changes. */
      channel: RGBChannel;
      /** The space the channel belongs to, needed when the color is written in another one. */
      colorSpace?: "rgb";
    }
  | {
      /** The one part of the color that this slider changes. */
      channel: HSLHSBSharedChannel;
      /** The space the channel belongs to, needed when the color is written in another one. */
      colorSpace?: "hsl" | "hsb";
    }
  | {
      /** The one part of the color that this slider changes. */
      channel: AlphaChannel;
      /** Any space, as each of them can be transparent. */
      colorSpace?: ColorSpace;
    };

/** The channels that only one space has, and which one that is. */
const CHANNEL_TO_REQUIRED_COLORSPACE: Partial<Record<string, ColorSpace>> = {
  red: "rgb",
  green: "rgb",
  blue: "rgb",
  lightness: "hsl",
  brightness: "hsb",
};

/** The channels that `hsl` and `hsb` have, but not `rgb`. */
const HSL_HSB_ONLY_CHANNELS = new Set(["hue", "saturation"]);

/** Tells the developer about a wrong prop. A production build says nothing. */
function warnInDev(message: string) {
  if (DEV) {
    // eslint-disable-next-line no-console
    console.warn(message);
  }
}

/**
 * The space to use for a channel. A pair that cannot be, such as `red` in `hsl`, is put right with a warning.
 */
function getValidColorSpace(channel: string, colorSpace?: ColorSpace): ColorSpace | undefined {
  const requiredSpace = CHANNEL_TO_REQUIRED_COLORSPACE[channel];

  if (requiredSpace && colorSpace && colorSpace !== requiredSpace) {
    warnInDev(
      `[Rivet UI ColorSlider] Invalid combination: channel="${channel}" requires colorSpace="${requiredSpace}", ` +
        `but received colorSpace="${colorSpace}". Auto-correcting to "${requiredSpace}".`,
    );

    return requiredSpace;
  }

  if (HSL_HSB_ONLY_CHANNELS.has(channel) && colorSpace === "rgb") {
    warnInDev(
      `[Rivet UI ColorSlider] Invalid combination: channel="${channel}" is not available in RGB color space. ` +
        `Use colorSpace="hsl" or colorSpace="hsb" instead. Auto-correcting to "hsl".`,
    );

    return "hsl";
  }

  return colorSpace;
}

/** The functions that give the class of each part. */
type ColorSliderSlots = ReturnType<typeof colorSliderVariants>;

let SLOTS: ColorSliderSlots | undefined;
/** The classes of all parts, made once for every slider on the page. */
const slotsFor = (): ColorSliderSlots => (SLOTS ??= colorSliderVariants({}));

/** The classes for a part, `undefined` outside of a `ColorSlider`. */
const slotsOf = (state: ColorSliderState | null | undefined): ColorSliderSlots | undefined =>
  state ? slotsFor() : undefined;

/** Props of the slider without its channel, which `ColorSliderChannelProps` adds. */
interface ColorSliderRootBaseProps
  extends Omit<ColorSliderPrimitiveProps, "channel" | "colorSpace">, ColorSliderVariants {
  /**
   * Whether the thumb travels to a new place, digits roll and the track gives at its end. The value is there at once either way. Read
   * once at mount.
   *
   * @default true
   */
  isAnimated?: boolean;
}

/** One motion for all sliders. No bubble with the value: the thumb shows its color. */
const MOTION = sliderMotion({ hasBubble: false });

/** Props of the slider that changes one channel of a color. */
type ColorSliderRootProps = ColorSliderRootBaseProps & ColorSliderChannelProps;

/** The slider for one channel of a color, such as the hue. It holds the label, the value and the track. */
const ColorSliderRoot = (props: ColorSliderRootProps): JSX.Element => {
  const [local, rest] = splitLive(
    props as ColorSliderRootBaseProps & {
      /** Any channel, as the pairs are only checked for the app. */
      channel: ColorChannel;
      /** The space the app asked for, right or wrong. */
      colorSpace?: ColorSpace;
    },
    ["channel", "class", "colorSpace", "orientation", "value", "defaultValue", "isAnimated"],
  );
  const validColorSpace = getValidColorSpace(local.channel, local.colorSpace);
  /** The class of the slider, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsFor().base());
  const cls = hasLiveProp(local, ["class"])
    ? (values: ColorSliderRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <ColorSliderPrimitive
      channel={local.channel}
      colorSpace={validColorSpace}
      data-slot="color-slider"
      orientation={local.orientation ?? "horizontal"}
      motion={local.isAnimated === false ? undefined : MOTION}
      {...(rest as object)}
      {...colorProps(local, ["value", "defaultValue"])}
      class={cls as never}
    />
  );
};

/** Props of the text that says the value, such as `200°` or `50%`. */
interface ColorSliderOutputProps extends SliderOutputPrimitiveProps {}

/** The text that says the value of the channel. Give it a function as children to write it your way. */
const ColorSliderOutput = (props: ColorSliderOutputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const state = useContext(ColorSliderStateContext);
  /** The class of the value, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(state)?.output());
  const cls = hasLiveProp(local, ["class"])
    ? (values: SliderRenderProps) => renderClass(classOf(), values)
    : classOf();

  // `children` as a prop: a function JSX child would be a slot accessor, not the cdk render-prop child.
  const children =
    local.children !== undefined ? local.children : () => (state ? getThumbValueLabel(state) : "");
  return (
    <SliderOutputPrimitive
      class={cls as never}
      data-slot="color-slider-output"
      {...(rest as object)}
      children={children as never}
    />
  );
};

/** Props of the track with the colors, which holds the thumb. */
interface ColorSliderTrackProps extends SliderTrackPrimitiveProps {}

/** The track, painted with every color the channel can give. Transparent ones lie on a checkerboard. */
const ColorSliderTrack = (props: ColorSliderTrackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const state = useContext(ColorSliderStateContext);
  /** The class of the track, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(state)?.track());
  const cls = hasLiveProp(local, ["class"])
    ? (values: SliderTrackRenderProps) => renderClass(classOf(), values)
    : classOf();
  const style = local.style;

  return (
    <SliderTrackPrimitive
      class={cls as never}
      data-slot="color-slider-track"
      style={(
        renderProps: SliderTrackRenderProps & {
          /** The style of the track with its gradient, before ours is added. */
          defaultStyle: StyleObject;
        },
      ) => {
        // The gradient ends before the round ends of the track do, so each end gets the color next to it.
        let start = "transparent";
        let end = "transparent";
        if (state) {
          const displayColor = getDisplayColor(state);
          const range = displayColor.getChannelRange(state.channel);
          start = displayColor.withChannelValue(state.channel, range.minValue).toString("css");
          end = displayColor.withChannelValue(state.channel, range.maxValue).toString("css");
        }
        const userStyle =
          typeof style === "function" ? (style as (v: unknown) => StyleObject)(renderProps) : style;
        return {
          background: `${renderProps.defaultStyle.background}, repeating-conic-gradient(#efefef 0% 25%, #f7f7f7 0% 50%) 50% / 16px 16px`,
          "--track-end-color": end,
          "--track-start-color": start,
          ...(userStyle as StyleObject),
        };
      }}
      {...(rest as object)}
    />
  );
};

/** Props of the thumb that is dragged along the track. */
interface ColorSliderThumbProps extends ColorThumbPrimitiveProps {}

/** The thumb that is dragged along the track, filled with the color it stands on. */
const ColorSliderThumb = (props: ColorSliderThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const state = useContext(ColorSliderStateContext);
  /** The class of the thumb, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(state)?.thumb());
  const cls = hasLiveProp(local, ["class"])
    ? (values: ColorThumbRenderProps) => renderClass(classOf(), values)
    : classOf();
  const style = local.style;

  return (
    <ColorThumbPrimitive
      class={cls as never}
      data-slot="color-slider-thumb"
      style={(
        renderProps: ColorThumbRenderProps & {
          /** The place and the color of the thumb, before our style is added. */
          defaultStyle: StyleObject;
        },
      ) => {
        const userStyle =
          typeof style === "function" ? (style as (v: unknown) => StyleObject)(renderProps) : style;
        return {
          ...renderProps.defaultStyle,
          backgroundColor: renderProps.isDisabled() ? undefined : renderProps.defaultStyle.backgroundColor,
          ...(userStyle as StyleObject),
        };
      }}
      {...(rest as object)}
    />
  );
};

export { ColorSliderRoot, ColorSliderOutput, ColorSliderTrack, ColorSliderThumb };

export type {
  ColorSliderRootProps,
  ColorSliderOutputProps,
  ColorSliderTrackProps,
  ColorSliderThumbProps,
  HSLChannel,
  HSBChannel,
  RGBChannel,
  HSLHSBSharedChannel,
  AlphaChannel,
  ColorSliderChannelProps,
};
