import type { Color } from "@rivetjs/cdk/color";
import { useLocale } from "@rivetjs/cdk/i18n";
import { isSameTone } from "@rivetjs/cdk/light-tone";
import type { LightTone } from "@rivetjs/cdk/light-tone";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, StyleProp } from "../../utils/part-props.ts";
import { ColorAreaLine, ColorAreaRoot, ColorAreaThumb } from "../color-area/color-area.tsx";
import { usePadContext } from "./context.ts";
import {
  colorAt,
  dotColor,
  dotSpots,
  kelvinAtSpot,
  kelvinByFinger,
  kelvinByKey,
  strengthAt,
  whiteStops,
} from "./field-spots.ts";
import { colorName, kelvinText } from "./light-name.ts";

const SLOTS = lightPadVariants();

/** Props of the field. Its size and corners are CSS variables. */
export interface LightPadFieldProps extends Omit<ElementProps<"div">, "aria-label" | "onChange" | "style"> {
  /** Styles and CSS variables for the field. */
  style?: StyleProp;
}

/** The colors and the dots under the finger, a `ColorArea` for all three kinds of light. */
export const LightPadField = (props: LightPadFieldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const { allPresets, hold, labels, range, state } = usePadContext("LightPad.Field");
  const { locale } = useLocale();
  /** Whether the next change comes from a key, and not from a finger. */
  let isKey = false;

  /** The light without its brightness, which the field knows nothing of. */
  const tone = (): LightTone => state.light().tone;
  /** Paints a dot in the color it stands for. */
  const dotStyle = (index: number) => {
    const color = dotColor(tone(), index);
    return { "--color-area-thumb-color": color, backgroundColor: color };
  };

  /** Works out the light after one dot has moved. */
  const movedTone = (now: LightTone, spot: Color, index: number): LightTone => {
    if (now.kind === "color") return { kind: "color", color: colorAt(spot) };
    if (now.kind === "gradient") {
      const [first, middle, last] = now.colors;
      const moved = colorAt(spot);
      return {
        kind: "gradient",
        colors: [index === 0 ? moved : first, index === 1 ? moved : middle, index === 2 ? moved : last],
      };
    }
    const whites = untrack(range);
    const kelvin = isKey
      ? kelvinByKey(spot, now.kelvin, whites)
      : kelvinByFinger(spot, now.kelvin, whites, untrack(allPresets));
    return { kind: "white", kelvin };
  };

  /** Takes a step of the finger or of a key over into the light. */
  const change = (spots: Color[], index: number): void => {
    const now = untrack(state.light);
    hold(!isKey);
    const next = movedTone(now.tone, spots[index]!, index);
    if (!isSameTone(next, now.tone)) state.put({ ...now, tone: next });
  };

  /** Says to a screen reader which light a place stands for. */
  const spokenLight = (spot: Color): string => {
    if (untrack(tone).kind === "white") return kelvinText(kelvinAtSpot(spot, range()), labels());
    const strength = strengthAt(spot).toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
    return `${colorName({ kind: "color", color: colorAt(spot) }, locale)}, ${strength}`;
  };

  // The capture handlers run before the area hears of the key or the finger.
  return (
    <div
      class={SLOTS.frame()}
      onKeyDownCapture={() => {
        isKey = true;
      }}
      onPointerDownCapture={() => {
        isKey = false;
      }}
    >
      <ColorAreaRoot
        {...(rest as object)}
        aria-label={labels().light}
        axis={tone().kind === "white" ? "x" : undefined}
        class={composeSlotClassName(SLOTS.field, local.class)}
        colorSpace="hsb"
        isDisabled={state.isDisabled()}
        soloIndex={state.kind() === "gradient" ? undefined : 1}
        style={() => ({ ...local.style, background: "none", "--light-pad-whites": whiteStops(range()) })}
        values={() => dotSpots(tone(), range())}
        valueText={spokenLight}
        xChannel="hue"
        yChannel="saturation"
        onValuesChange={change}
        onValuesChangeEnd={() => {
          hold(false);
          state.end();
        }}
      >
        <div aria-hidden="true" class={SLOTS.whites()} data-slot="light-pad-whites" />
        <div aria-hidden="true" class={SLOTS.hues()} data-slot="light-pad-hues" />
        <ColorAreaLine />
        <ColorAreaThumb class={SLOTS.dot()} index={0} style={() => dotStyle(0)}>
          <span class={SLOTS.veil()} />
        </ColorAreaThumb>
        <ColorAreaThumb class={SLOTS.dot()} index={1} style={() => dotStyle(1)}>
          <span class={SLOTS.veil()} />
        </ColorAreaThumb>
        <ColorAreaThumb class={SLOTS.dot()} index={2} style={() => dotStyle(2)}>
          <span class={SLOTS.veil()} />
        </ColorAreaThumb>
      </ColorAreaRoot>
    </div>
  );
};
