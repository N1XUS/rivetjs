// The light of a lamp as plain data: a white tone, a color, or a gradient of several colors. And what it looks like on a screen.
// Colors are strings: `#ff9a3d`, `rgb(…)`, `hsl(…)` or `hsb(…)`, the form `ColorArea` and `parseColor` write.
import { clamp } from "../gestures/utils.ts";

export type LightTone =
  | { readonly kind: "white"; /** From warm (2200) to cool (6500). */ readonly kelvin: number }
  | { readonly kind: "color"; readonly color: string }
  | { readonly kind: "gradient"; /** From one end of the lamp to the other. */ readonly colors: readonly [string, string, string] };
export type LightKind = LightTone["kind"];

/** Red, green, blue, each 0 to 255. */
export type Rgb = readonly [number, number, number];

/** What a white lamp can do, in kelvin. */
export type KelvinRange = readonly [warmest: number, coolest: number];
export const KELVIN_RANGE: KelvinRange = [2200, 6500];

/** Chosen by eye, softer than a black body: a lamp of 2700 K looks warm, not orange. */
const WHITES: readonly (readonly [number, Rgb])[] = [
  [1800, [255, 141, 50]],
  [2200, [255, 158, 74]],
  [2700, [255, 190, 118]],
  [4000, [255, 226, 194]],
  [6500, [214, 229, 255]],
  [9000, [196, 216, 255]],
];

export const mixRgb = (a: Rgb, b: Rgb, share: number): Rgb => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share];

/** A white tone on a screen. Between two known tones in even steps of 1 / K, the way the eye sees them. */
export function kelvinRgb(kelvin: number): Rgb {
  const k = clamp(kelvin, WHITES[0]![0], WHITES[WHITES.length - 1]![0]);
  const index = Math.max(
    1,
    WHITES.findIndex(([at]) => k <= at),
  );
  const [from, a] = WHITES[index - 1]!;
  const [to, b] = WHITES[index]!;
  return mixRgb(a, b, (1 / k - 1 / from) / (1 / to - 1 / from));
}

/** Where a tone stands on a scale from warm (0) to cool (1), in even steps of 1 / K. */
export const kelvinShare = (kelvin: number, [warm, cool]: KelvinRange = KELVIN_RANGE): number => clamp((1 / kelvin - 1 / warm) / (1 / cool - 1 / warm), 0, 1);
/** The tone at a place of that scale. */
export const kelvinAt = (share: number, [warm, cool]: KelvinRange = KELVIN_RANGE): number => 1 / (1 / warm + (1 / cool - 1 / warm) * clamp(share, 0, 1));

export const hexOf = (color: Rgb): string =>
  `#${color
    .map((part) =>
      Math.round(clamp(part, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** Hue 0 to 360, saturation and brightness 0 to 1. */
export function hsbRgb(hue: number, saturation: number, brightness = 1): Rgb {
  const part = (n: number): number => {
    const k = (n + hue / 60) % 6;
    return 255 * brightness * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return [part(5), part(3), part(1)];
}

/** Reads a color string. Anything it does not know is white. */
export function rgbOf(color: string): Rgb {
  const text = color.trim();
  if (text[0] === "#") {
    const short = text.length < 7;
    const at = (i: number) => parseInt(short ? text[i + 1]!.repeat(2) : text.slice(1 + i * 2, 3 + i * 2), 16);
    return [at(0), at(1), at(2)];
  }
  const [a = 0, b = 0, c = 0] = (text.match(/-?[\d.]+/g) ?? ["255", "255", "255"]).map(Number);
  if (text.startsWith("hsb")) return hsbRgb(((a % 360) + 360) % 360, b / 100, c / 100);
  if (text.startsWith("hsl")) {
    const light = c / 100;
    const top = light + (b / 100) * Math.min(light, 1 - light);
    return hsbRgb(((a % 360) + 360) % 360, top ? 2 * (1 - light / top) : 0, top);
  }
  return [a, b, c];
}

/** Hue (0 to 360) and saturation (0 to 1) of a color. Its brightness is the lamp's business. */
export function hueOf(color: string): readonly [hue: number, saturation: number] {
  if (color.trimStart().startsWith("hsb")) {
    // As written: a color without saturation still has the hue it was given.
    const [h = 0, s = 0] = (color.match(/-?[\d.]+/g) ?? []).map(Number);
    return [((h % 360) + 360) % 360, s / 100];
  }
  const [r, g, b] = rgbOf(color);
  const top = Math.max(r, g, b);
  const way = top - Math.min(r, g, b);
  if (!way) return [0, 0];
  const hue = top === r ? (g - b) / way : top === g ? (b - r) / way + 2 : (r - g) / way + 4;
  return [(hue * 60 + 360) % 360, way / top];
}

/** The form in which tones are written. */
export const lightColor = (hue: number, saturation: number): string =>
  `hsb(${+(((hue % 360) + 360) % 360).toFixed(1)}, ${+(clamp(saturation, 0, 1) * 100).toFixed(1)}%, 100%)`;

/** How deep a full color is drawn: light on a wall is never as deep as paint. */
export const LIGHT_DEPTH = 0.81;

/** What a lamp of this color looks like. How bright it is, is another question. */
export function lightRgb(color: string): Rgb {
  const [hue, saturation] = hueOf(color);
  return hsbRgb(hue, saturation * LIGHT_DEPTH);
}

/** The colors of a tone as they are seen, one or three. */
export const toneRgb = (tone: LightTone): readonly Rgb[] =>
  tone.kind === "white" ? [kelvinRgb(tone.kelvin)] : tone.kind === "color" ? [lightRgb(tone.color)] : tone.colors.map(lightRgb);

/** A tone as a CSS background. */
export function toneCss(tone: LightTone, to = "right"): string {
  const colors = toneRgb(tone).map(hexOf);
  return colors.length > 1 ? `linear-gradient(to ${to}, ${colors.join(", ")})` : (colors[0] ?? "#ffffff");
}

/** The color of a list at a place from 0 to 1. */
export function colorAlong(colors: readonly Rgb[], share: number): Rgb {
  const last = colors.length - 1;
  if (last < 1) return colors[0] ?? [255, 255, 255];
  const at = clamp(share, 0, 1) * last;
  const index = Math.min(Math.floor(at), last - 1);
  return mixRgb(colors[index]!, colors[index + 1]!, at - index);
}

export const isSameTone = (a: LightTone, b: LightTone): boolean =>
  a.kind === b.kind && (a.kind === "white" ? a.kelvin === (b as typeof a).kelvin : toneRgb(a).map(hexOf).join() === toneRgb(b).map(hexOf).join());

/** The other kind of light, starting from the one that is on: nobody has to look for their color again. */
export function toneAs(kind: LightKind, from: LightTone, range: KelvinRange = KELVIN_RANGE): LightTone {
  if (kind === from.kind) return from;
  const [hue, saturation] =
    from.kind === "gradient"
      ? hueOf(from.colors[1])
      : from.kind === "color"
        ? hueOf(from.color)
        : from.kelvin < 3300
          ? [32, 0.7]
          : from.kelvin < 5000
            ? [43, 0.35]
            : [209, 0.3];
  if (kind === "white") return { kind, kelvin: clamp(hue > 144 && hue < 270 ? 6500 : 2700, ...range) };
  if (kind === "color") return { kind, color: lightColor(hue, saturation) };
  // Neighbors on both sides. The scale begins and ends at yellow green, so the three stay away from its ends.
  const middle = clamp((hue - HUE_START + 360) % 360, 43, 316.9);
  const at = (way: number): string => lightColor(middle + way + HUE_START, saturation);
  return { kind, colors: [at(-43), at(0), at(43)] };
}

/** A hue scale for light begins here: red, the most used end of the rainbow, is then in the middle of it and not on both edges. */
export const HUE_START = 90;

/** A lamp: what kind of light, and how much of it. */
export interface LightValue {
  readonly tone: LightTone;
  /** 0 is off, 1 is full. Left out: a lamp that cannot be dimmed. */
  readonly brightness?: number;
}

/** Whether two lamps look the same: a lamp that was asked for 60 % may answer 59.8 %, one asked for 2700 K may answer 2703 K. */
export const isSameLight = (a: LightValue, b: LightValue): boolean => {
  if (Math.abs((a.brightness ?? 1) - (b.brightness ?? 1)) >= 0.01) return false;
  // Off is off, whatever the color was.
  if (a.brightness === 0 && b.brightness === 0) return true;
  if (a.tone.kind === "white" && b.tone.kind === "white") return Math.abs(kelvinShare(a.tone.kelvin, WIDEST) - kelvinShare(b.tone.kelvin, WIDEST)) < 0.01;
  return isSameTone(a.tone, b.tone);
};
const WIDEST: KelvinRange = [1500, 9000];

/** A ready light: its name and what it is. */
export interface LightPreset {
  readonly name: string;
  readonly tone: LightTone;
}

const color = (name: string, hue: number, saturation: number): LightPreset => ({ name, tone: { kind: "color", color: lightColor(hue, saturation) } });
const gradient = (name: string, ...parts: [readonly [number, number], readonly [number, number], readonly [number, number]]): LightPreset => {
  const [a, b, c] = parts;
  return { name, tone: { kind: "gradient", colors: [lightColor(...a), lightColor(...b), lightColor(...c)] } };
};
const white = (name: string, kelvin: number): LightPreset => ({ name, tone: { kind: "white", kelvin } });

/** Ready lights of every kind. Your own list replaces them. */
export const LIGHT_PRESETS: readonly LightPreset[] = [
  white("Candle", 2200),
  white("Warm white", 2700),
  white("Neutral", 4000),
  white("Daylight", 6500),
  color("Coral", 7, 0.75),
  color("Amber", 36, 0.85),
  color("Mint", 151, 0.6),
  color("Sky", 198, 0.65),
  color("Violet", 274, 0.7),
  color("Pink", 324, 0.6),
  gradient("Sunset", [335, 0.7], [7, 0.8], [40, 0.85]),
  gradient("Lagoon", [166, 0.7], [194, 0.75], [238, 0.7]),
  gradient("Aurora", [130, 0.65], [180, 0.6], [277, 0.7]),
  gradient("Bloom", [259, 0.6], [302, 0.6], [349, 0.55]),
];
