/** Limits that keep every generated avatar inside one palette. */
export interface AvatarPalette {
  /** Allowed parts of the colour wheel, in degrees. */
  hues: [from: number, to: number][];
  /** How far the second hue lies from the first, in degrees. */
  drift: [least: number, most: number];
  /** Largest lean of the gradient to either side, in degrees. */
  tilt: number;
}

/** Colours of one person, ready to become CSS variables. */
export interface NameColors {
  /** Hue at the light end of the gradient. */
  hue: number;
  /** Hue at the deep end, also used for the letters. */
  deepHue: number;
  /** Lean of the gradient away from its usual direction. */
  tilt: number;
}

/** Default palette: every hue except yellow to olive, where faces look ill. */
export const AVATAR_PALETTE: AvatarPalette = {
  hues: [
    [0, 62],
    [148, 360],
  ],
  drift: [24, 48],
  tilt: 28,
};

/** Picks colours for a name, always the same ones for the same name. Limits left out keep their default. */
export function nameColors(name: string, limits?: Partial<AvatarPalette>): NameColors {
  const palette = { ...AVATAR_PALETTE, ...limits };
  const random = randomFrom(name);
  const hue = pickHue(palette.hues, random());
  const deepHue = pickDeepHue(hue, palette, random);
  const tilt = between(-palette.tilt, palette.tilt, random());

  return { hue: Math.round(hue), deepHue: Math.round(deepHue), tilt: Math.round(tilt) };
}

/** Lays all allowed arcs end to end and takes the hue at `share` of their length. */
function pickHue(arcs: AvatarPalette["hues"], share: number): number {
  let rest = share * arcs.reduce((sum, [from, to]) => sum + to - from, 0);

  for (const [from, to] of arcs) {
    if (rest <= to - from) return from + rest;
    rest -= to - from;
  }

  return arcs[0][0];
}

/** Steps away from the first hue to a random side, or to the other side when that leaves the palette. */
function pickDeepHue(hue: number, palette: AvatarPalette, random: () => number): number {
  const drift = between(...palette.drift, random());
  const sides = random() < 0.5 ? [hue - drift, hue + drift] : [hue + drift, hue - drift];

  // A very narrow palette has room on neither side: one hue, light to deep.
  return sides.find((side) => isAllowed(side, palette.hues)) ?? hue;
}

/** Tells whether a hue lies on one of the allowed arcs, also across 0°. */
function isAllowed(hue: number, arcs: AvatarPalette["hues"]): boolean {
  return arcs.some(([from, to]) => (((hue - from) % 360) + 360) % 360 <= to - from);
}

/** Takes the number that lies at `share` of the way between two others. */
function between(least: number, most: number, share: number): number {
  return least + share * (most - least);
}

/** Makes a random number generator that repeats itself for the same name. */
function randomFrom(name: string): () => number {
  let seed = 7;
  for (const letter of name.trim().toLowerCase()) seed = (Math.imul(seed, 31) + letter.codePointAt(0)!) >>> 0;

  return () => {
    seed = (seed + 0x9e3779b9) >>> 0;
    let mixed = Math.imul(seed ^ (seed >>> 16), 0x85ebca6b);
    mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
    return ((mixed ^ (mixed >>> 16)) >>> 0) / 2 ** 32;
  };
}
