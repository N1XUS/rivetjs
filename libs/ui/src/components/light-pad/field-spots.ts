import type { Color } from "@rivetjs/cdk/color";
import { tick } from "@rivetjs/cdk/gestures";
import {
  HUE_START,
  hexOf,
  hueOf,
  kelvinAt,
  kelvinRgb,
  kelvinShare,
  lightColor,
  toneRgb,
} from "@rivetjs/cdk/light-tone";
import type { KelvinRange, LightPreset, LightTone } from "@rivetjs/cdk/light-tone";

/** So close to a ready white tone the dot drops into it, in shares of the scale. */
const CATCH = 0.018;
/** How far a key moves the dot on the white scale, in shares of the scale. */
const KEY_STEP = 0.02;
const SHIFT_KEY_STEP = 0.1;
/** The area moves a hue by 1 for a key and by more for a key with Shift. */
const LONGEST_KEY_WAY = 5;
/** The last hue of the scale: 360 would be written as 0, the other end. */
const LAST_HUE = 359.9;
/** The whites whose look is known. Between them straight lines are right. */
const KNOWN_WHITES = [2200, 2700, 4000, 6500];

/* From a light to the field ---------------------------------------------------------------------- */

/** Finds the places of the three dots. A light with one color puts them all on one place. */
export function dotSpots(tone: LightTone, range: KelvinRange): string[] {
  if (tone.kind === "gradient") return tone.colors.map(colorSpot);
  const spot =
    tone.kind === "white" ? spotAt(kelvinShare(tone.kelvin, range) * 360, 0.5) : colorSpot(tone.color);
  return [spot, spot, spot];
}

/** The color of one dot: its own in a gradient, else the one of the light. */
export function dotColor(tone: LightTone, index: number): string {
  const colors = toneRgb(tone);
  return hexOf(colors[colors.length > 1 ? index : 0]!);
}

/** The whites from warm to cool, as the stops of a CSS gradient between the edges of the field. */
export function whiteStops(range: KelvinRange): string {
  const [warmest, coolest] = range;
  const between = KNOWN_WHITES.filter((kelvin) => kelvin > warmest && kelvin < coolest);
  /** Writes one stop: its color, and its place inside the edges. */
  const stop = (kelvin: number): string => {
    const share = kelvinShare(kelvin, range).toFixed(4);
    const place = `calc(var(--light-pad-edge) + (100% - 2 * var(--light-pad-edge)) * ${share})`;
    return `${hexOf(kelvinRgb(kelvin))} ${place}`;
  };
  return [warmest, ...between, coolest].map(stop).join(", ");
}

/** A place on the field, 0 to 360 across and 0 to 1 up, written as the color the area moves around. */
const spotAt = (across: number, up: number): string =>
  `hsb(${Math.min(LAST_HUE, across)}, ${up * 100}%, 100%)`;

/** Finds the place of a color. The hue is turned, so that red lies in the middle and not on both edges. */
const colorSpot = (color: string): string => {
  const [hue, saturation] = hueOf(color);
  return spotAt((hue - HUE_START + 360) % 360, saturation);
};

/* From the field to a light ---------------------------------------------------------------------- */

/** Reads the color of a light from a place on the field. */
export const colorAt = (spot: Color): string =>
  lightColor(Math.min(LAST_HUE, spot.getChannelValue("hue")) + HUE_START, strengthAt(spot));

/** Reads how strong a color is from its height on the field, 0 to 1. */
export const strengthAt = (spot: Color): number => spot.getChannelValue("saturation") / 100;

/** Reads a white tone from a place on the field, exactly where it is. */
export const kelvinAtSpot = (spot: Color, range: KelvinRange): number =>
  kelvinAt(spot.getChannelValue("hue") / 360, range);

/** Moves a white tone by one step of a key, in the direction the area went. */
export function kelvinByKey(spot: Color, now: number, range: KelvinRange): number {
  const from = kelvinShare(now, range);
  const way = spot.getChannelValue("hue") - from * 360;
  const step = Math.abs(way) > LONGEST_KEY_WAY ? SHIFT_KEY_STEP : KEY_STEP;
  return Math.round(kelvinAt(from + Math.sign(way) * step, range));
}

/** Finds the white tone under a finger. Close to a ready one it drops into that, with a tick. */
export function kelvinByFinger(
  spot: Color,
  now: number,
  range: KelvinRange,
  presets: readonly LightPreset[],
): number {
  const ready = readyWhiteNear(spot.getChannelValue("hue") / 360, range, presets);
  if (ready === undefined) return Math.round(kelvinAtSpot(spot, range));
  if (ready !== now) tick(6);
  return ready;
}

/** Looks for a ready white tone at a place of the scale. Those at its ends need no help. */
function readyWhiteNear(
  share: number,
  range: KelvinRange,
  presets: readonly LightPreset[],
): number | undefined {
  for (const { tone } of presets) {
    if (tone.kind !== "white" || tone.kelvin <= range[0] || tone.kelvin >= range[1]) continue;
    if (Math.abs(kelvinShare(tone.kelvin, range) - share) <= CATCH) return tone.kelvin;
  }
  return undefined;
}
