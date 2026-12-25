// Effect colours. A palette becomes a 256-entry RGB table that wraps around. Named palettes have
// one set for dark and one for light surfaces (light needs deeper, more saturated colours to read on white); your own colours
// are mixed in OKLab, so blends stay clean.

/** A named palette, or your own CSS colours in order (the last one runs back into the first). */
export type EffectPalette = "spectrum" | "brand" | "ocean" | "ember" | "mono" | readonly string[];

/** Colours for a dark and for a light surface: what glows on black is too pale on white. */
export interface EffectPalettes {
  dark: readonly string[];
  light: readonly string[];
}

export type Rgb = readonly [number, number, number];
type Stop = readonly [at: number, r: number, g: number, b: number];

// Effect light, not theme tokens: these are the product of the look itself. Apps pass their own colours through `palette`.
const DARK: Record<string, readonly Stop[]> = {
  spectrum: [
    [0, 255, 140, 30],
    [0.14, 255, 50, 110],
    [0.28, 200, 80, 255],
    [0.42, 50, 110, 255],
    [0.56, 30, 200, 255],
    [0.7, 30, 235, 130],
    [0.86, 220, 215, 60],
    [1, 255, 140, 30],
  ],
  brand: [
    [0, 3, 96, 250],
    [0.18, 91, 0, 248],
    [0.36, 249, 48, 191],
    [0.5, 255, 150, 50],
    [0.64, 249, 48, 120],
    [0.8, 150, 60, 255],
    [0.9, 1, 200, 245],
    [1, 3, 96, 250],
  ],
  ocean: [
    [0, 3, 96, 250],
    [0.3, 1, 190, 220],
    [0.55, 80, 230, 190],
    [0.8, 60, 130, 255],
    [1, 3, 96, 250],
  ],
  ember: [
    [0, 255, 90, 60],
    [0.3, 255, 170, 50],
    [0.6, 249, 48, 120],
    [0.85, 200, 40, 160],
    [1, 255, 90, 60],
  ],
};
const LIGHT: Record<string, readonly Stop[]> = {
  spectrum: [
    [0, 240, 88, 0],
    [0.14, 232, 0, 86],
    [0.28, 160, 20, 240],
    [0.42, 28, 80, 250],
    [0.56, 0, 150, 240],
    [0.7, 0, 184, 140],
    [0.84, 250, 160, 0],
    [1, 240, 88, 0],
  ],
  brand: [
    [0, 3, 80, 240],
    [0.18, 91, 0, 248],
    [0.36, 226, 0, 160],
    [0.5, 240, 96, 0],
    [0.64, 235, 0, 96],
    [0.8, 130, 30, 250],
    [0.9, 0, 140, 225],
    [1, 3, 80, 240],
  ],
  ocean: [
    [0, 3, 80, 240],
    [0.3, 0, 140, 190],
    [0.55, 0, 158, 130],
    [0.8, 40, 90, 250],
    [1, 3, 80, 240],
  ],
  ember: [
    [0, 235, 50, 20],
    [0.3, 236, 120, 0],
    [0.6, 226, 0, 96],
    [0.85, 170, 10, 140],
    [1, 235, 50, 20],
  ],
};

const parsed = new Map<string, Rgb>();
let probe: CanvasRenderingContext2D | null | undefined;

/** Any CSS colour as sRGB bytes; `fallback` where there is no canvas or the colour is invalid. */
export function readColor(color: string, fallback: Rgb = [40, 40, 40]): Rgb {
  const known = parsed.get(color);
  if (known) return known;
  if (probe === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    probe = canvas.getContext?.("2d", { willReadFrequently: true }) ?? null;
  }
  if (!probe || !color) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = `rgb(${fallback.join(" ")})`;
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  const rgb: Rgb = [r!, g!, b!];
  if (parsed.size > 200) parsed.clear();
  parsed.set(color, rgb);
  return rgb;
}

/** The host shows light text, so its surface is dark. Works for scoped themes and coloured hosts alike. */
export function isDarkSurface([r, g, b]: Rgb): boolean {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function oklab([r8, g8, b8]: Rgb): [number, number, number] {
  const r = toLinear(r8 / 255);
  const g = toLinear(g8 / 255);
  const b = toLinear(b8 / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function writeOklab(out: Float32Array, at: number, L: number, a: number, b: number): void {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const byte = (v: number) => 255 * Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, v)))));
  out[at] = byte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  out[at + 1] = byte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  out[at + 2] = byte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}

/** 256 × RGB for a palette on a dark or light surface; `text` is the host's text colour (used by `"mono"`). */
export function paletteTable(palette: EffectPalette, dark: boolean, text: Rgb): Float32Array {
  const table = new Float32Array(768);
  if (typeof palette !== "string") {
    const colors = palette.map((color) => oklab(readColor(color, text)));
    const n = colors.length;
    if (!n) return paletteTable("mono", dark, text);
    for (let i = 0; i < 256; i++) {
      const p = (i / 256) * n;
      const q = p - Math.floor(p);
      const e = q * q * (3 - 2 * q);
      const from = colors[Math.floor(p)]!;
      const to = colors[(Math.floor(p) + 1) % n]!;
      writeOklab(table, i * 3, from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e);
    }
    return table;
  }
  const stops = (dark ? DARK : LIGHT)[palette];
  for (let i = 0; i < 256; i++) {
    if (!stops) {
      table.set(text, i * 3);
      continue;
    }
    const p = i / 255;
    let k = 1;
    while (stops[k]![0] < p) k++;
    const from = stops[k - 1]!;
    const to = stops[k]!;
    const q = (p - from[0]) / (to[0] - from[0]);
    for (let c = 1; c < 4; c++) table[i * 3 + c - 1] = from[c]! + (to[c]! - from[c]!) * q;
  }
  return table;
}

/** A canvas cannot read custom properties: `var(--accent)` becomes the value it has on `layer` right now. */
export function resolveColors(layer: HTMLElement, colors: readonly string[]): readonly string[] {
  if (!colors.some((color) => color.includes("var("))) return colors;
  const style = getComputedStyle(layer);
  return colors.map((color) =>
    color.replace(
      /var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/g,
      (_, name: string, fallback?: string) => style.getPropertyValue(name).trim() || fallback?.trim() || "",
    ),
  );
}

/** The same for a palette, which may also be a name. */
export const resolvePalette = (layer: HTMLElement, palette: EffectPalette = "spectrum"): EffectPalette =>
  typeof palette === "string" ? palette : resolveColors(layer, palette);

/** `true` when a palette has one set per surface. */
export const isPair = (palette: EffectPalette | EffectPalettes | undefined): palette is EffectPalettes => typeof palette === "object" && "dark" in palette;

/** A table that eases towards the current palette and theme, so a change is a blend and not a cut. */
export interface LivePalette {
  readonly table: Float32Array;
  /** Host text colour at the last check. */
  readonly text: Rgb;
  readonly dark: boolean;
  /** Re-reads the host's text colour and picks the target table. */
  aim(element: Element, palette: EffectPalette): void;
  /** Moves towards the target; `false` once there. */
  ease(delta: number): boolean;
}

export function livePalette(): LivePalette {
  let table = new Float32Array(768);
  let goal: Float32Array | undefined;
  let key = "";
  let moving = false;
  let text: Rgb = [40, 40, 40];
  let dark = false;
  return {
    get table() {
      return table;
    },
    get text() {
      return text;
    },
    get dark() {
      return dark;
    },
    aim(element, palette) {
      const color = getComputedStyle(element).color;
      const next = color + "|" + (typeof palette === "string" ? palette : palette.join("|"));
      if (next === key) return;
      key = next;
      text = readColor(color);
      dark = isDarkSurface(text);
      const first = !goal;
      goal = paletteTable(palette, dark, text);
      if (first) table = goal.slice();
      else moving = true;
    },
    ease(delta) {
      if (!moving || !goal) return false;
      const k = 1 - Math.exp(-delta * 5);
      let far = 0;
      for (let i = 0; i < 768; i++) {
        const d = goal[i]! - table[i]!;
        table[i]! += d * k;
        if (d > far || -d > far) far = Math.abs(d);
      }
      if (far < 1) {
        table.set(goal);
        moving = false;
      }
      return moving;
    },
  };
}
