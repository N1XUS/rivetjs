import { parseColor } from "@rivetjs/cdk/color";
import { hexOf, isSameTone, toneRgb } from "@rivetjs/cdk/light-tone";
import type { LightPreset, LightTone } from "@rivetjs/cdk/light-tone";

import type { LightPadLabels } from "./labels.ts";

const KELVIN_STEP = 50;

/** What a name is made of besides the light itself. */
interface NameSources {
  /** Ready lights, whose own names come first. */
  presets: readonly LightPreset[];
  /** The words of the pad, for whites and gradients. */
  labels: LightPadLabels;
  /** Language that names of colors are written in. */
  locale: string;
}

/** Names a light: as the ready one it is, by its kelvin, or by its color. */
export function lightName(tone: LightTone, { presets, labels, locale }: NameSources): string {
  const ready = presets.find((preset) => isSameTone(preset.tone, tone));
  if (ready) return ready.name;
  if (tone.kind === "white") return kelvinText(tone.kelvin, labels);
  if (tone.kind === "gradient") return labels.ownGradient;
  const name = colorName(tone, locale);
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

/** Writes a white tone in steps of 50 K, because nobody sees less than that. */
export const kelvinText = (kelvin: number, labels: LightPadLabels): string =>
  labels.kelvin(Math.round(kelvin / KELVIN_STEP) * KELVIN_STEP);

/** Names the color a lamp seems to have, in the language of the page. */
export const colorName = (tone: LightTone, locale: string): string =>
  parseColor(hexOf(toneRgb(tone)[0]!)).getColorName(locale);
