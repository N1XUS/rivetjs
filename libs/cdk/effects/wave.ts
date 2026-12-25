// A wave between two views. A press pulls the content towards the pointer; letting go sends a soft front out of that point,
// the new view appears behind it, and colour stays on the edges for a moment and drifts off.
//
// DOM contract (the caller renders it, final on the server):
//   host                          position: relative; overflow: clip; its size never changes
//   ├ [data-wave-content]         holds both views and everything that bends; larger than the host on every side (28 px in
//   │ │                           `@rivetjs/ui`), so bending never pulls an empty edge into sight
//   │ ├ [data-wave-view]          the "from" view
//   │ └ [data-wave-view]          the "to" view; the hidden one of the two is `inert`
//   ├ [data-wave-light]           optional empty layer for the light and the filter; the host itself without it
//   └ anything else               stays still (the button that starts the wave)
// The host has `data-waving` while a wave runs: both views must be visible then, the one without `inert` on top. Views need an
// opaque background, the new one covers the old one.
//
// Two ways to draw the same motion:
// - full: an SVG filter bends the content (displacement maps, one offset per colour channel, a smear along the pull);
// - light: CSS blur and stretch. Safari draws SVG filters on the processor, so it always gets this one; any other browser
//   switches after five late frames. A running wave keeps the way it started with.
// Nothing is created before the first wave of a host.
import { moveFocus } from "../gestures/focus.ts";
import { BAYER, type EffectLook, fadeSnapshot, lookName } from "./cells.ts";
import { clamp01, fraction, prefersStill, smooth, startDrawing, stopDrawing, TAU, wakeDrawing } from "./loop.ts";
import { type EffectPalette, isDarkSurface, paletteTable, readColor, resolvePalette, type Rgb } from "./palette.ts";

/** Where a wave starts, in px from the host's top left corner. */
export interface WaveSource {
  x: number;
  y: number;
  /** Half the width of the pressed element: the front starts as wide as the element. @default 0 */
  halfWidth?: number;
}

/** A named point of the host (`start` / `end` follow the text direction), or a share of its width and height (0–1). */
export type WaveOrigin = "center" | "top" | "bottom" | "start" | "end" | { x: number; y: number };

export interface WaveLook {
  /** How the light on the front is drawn. @default "dither" */
  look?: EffectLook;
  /** @default "spectrum" */
  palette?: EffectPalette;
  /** Length of the wave as a factor; the pull keeps its own pace. @default 1 */
  duration?: number;
}

export interface WaveOptions extends WaveSource, WaveLook {
  /** Pull and wait for `releaseWave`. Without it the wave takes a short pull and goes. @default false */
  held?: boolean;
  /** The views change now. Return `false` to call the wave off: the content springs back to the old view. */
  onSwap?: () => boolean | void;
}

export interface SyncWaveOptions extends WaveLook {
  /** Start of the wave when no press asked for the change. @default "center" */
  origin?: WaveOrigin;
}

/** Seconds the front needs to cross the host. */
const FRONT = 0.82;
/** Seconds the colour stays on the edges after that. */
const AFTERGLOW = 0.8;
/** Shortest pull before the front leaves, in seconds. */
const PULL = 0.2;
/** Without a frame for this long (hidden tab, scrolled away) the views change without a wave, in ms. */
const NO_FRAME = 700;
const FADE = 200;
/** The light canvas is larger than the host by this many px on each side: its blur has no visible end. */
const MARGIN = 12;
const LATE_FRAME = 30;
const LATE_LIMIT = 5;
/** Largest fixed part of the displacement, in px. */
const ROOM = 52;

interface Run extends WaveSource {
  options: WaveOptions;
  halfWidth: number;
  /** Distance from the source to the farthest corner. */
  far: number;
  /** Share of the pull across and down (0 in the middle of the host, there is nowhere to lean). Across it only smears. */
  leanX: number;
  leanY: number;
  time: number;
  /** Seconds since the front left; -1 before. */
  front: number;
  /** `[value, velocity]` of the pull, 0–1 and a little past. */
  pull: [number, number];
  held: boolean;
  /** Called off: springs back. */
  off: boolean;
  light: boolean;
  settled: boolean;
  radiusX: number;
  radiusY: number;
}

interface Bend {
  id: string;
  filter: Element;
  ring: Element;
  pull: Element;
  ringShift: Element;
  pullShift: Element;
  /** Per colour channel: the displacement and the offset that takes back its fixed part. */
  displace: [move: Element, back: Element][];
  blur: Element;
  ringSmear: Element;
  pullSmear: Element;
}

interface Glow {
  context: CanvasRenderingContext2D;
  key: string;
  look: string;
  cell: number;
  columns: number;
  rows: number;
  image: ImageData;
  /** Turn around the source, turn around the middle, distance from the edge: per cell. */
  aroundSource: Float32Array;
  aroundMiddle: Float32Array;
  edge: Float32Array;
  table: Float32Array;
  lit: boolean;
}

interface Wave {
  host: HTMLElement;
  content: HTMLElement;
  views: readonly [HTMLElement, HTMLElement];
  layer: HTMLElement;
  run: Run | undefined;
  /** Start as soon as the front has passed. `to`: only when that view is not shown yet. */
  queued: { options: WaveOptions; to?: boolean } | undefined;
  /** Source of a press whose change was not accepted yet. */
  asked: WaveSource | undefined;
  isAttached: boolean;
  width: number;
  height: number;
  /** Px the content reaches past the host on each side. */
  bleed: number;
  clock: number;
  timer: ReturnType<typeof setTimeout> | undefined;
  bend: Bend | undefined;
  glow: Glow | undefined;
}

const waves = new WeakMap<HTMLElement, Wave>();
let light: boolean | undefined;
let late = 0;
let count = 0;

/* ------------------------------------------------------------------------------------------------------------------------
 * Displacement maps (one pair for the page)
 * ----------------------------------------------------------------------------------------------------------------------*/
/** Writes one pixel (RGBA) at `at`. */
type Paint = (data: Uint8ClampedArray, at: number, x: number, y: number, distance: number) => void;
let maps: { ring: string; pull: string } | undefined;

function drawMap(size: number, paint: Paint): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) / size) * 2 - 1;
    const y = ((((i / size) | 0) + 0.5) / size) * 2 - 1;
    paint(image.data, i * 4, x, y, Math.sqrt(x * x + y * y) || 1e-4);
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Green: the shift up or down; blue: how much smear. */
function shift(data: Uint8ClampedArray, at: number, amount: number, y: number, distance: number, smear: number): void {
  data[at] = 0;
  data[at + 1] = 128 + (127 * amount * y) / distance;
  data[at + 2] = 255 * smooth(smear);
  data[at + 3] = 255;
}

// Drawn during the first press, so they are small: smooth ramps, and the filter interpolates between their pixels.
const waveMaps = () =>
  (maps ??= {
    // A lens on the front: pushes outwards behind it, inwards ahead of it.
    ring: drawMap(160, (data, at, x, y, d) => {
      const q = (d - 0.7) / 0.28;
      const amount = Math.abs(q) < 1 ? -Math.sin(q * Math.PI) * Math.cos((q * Math.PI) / 2) ** 2 * 1.5 : 0;
      shift(data, at, amount, y, d, d > 0.76 ? 1 - (d - 0.76) / 0.22 : (d - 0.18) / 0.5);
    }),
    // Everything leans towards the source, most at a third of the way.
    pull: drawMap(128, (data, at, x, y, d) =>
      shift(data, at, Math.min(1, (d / 0.3) * Math.exp(0.5 * (1 - (d / 0.3) ** 2))) * clamp01((1 - d) * 6), y, d, (0.78 - d) / 0.7),
    ),
  });

/* ------------------------------------------------------------------------------------------------------------------------
 * The filter
 * ----------------------------------------------------------------------------------------------------------------------*/
const SVG = "http://www.w3.org/2000/svg";

function add(parent: Element, name: string, attributes: Record<string, string | number>): Element {
  const element = document.createElementNS(SVG, name);
  for (const key in attributes) element.setAttribute(key, String(attributes[key]));
  parent.append(element);
  return element;
}

function set(element: Element, values: Record<string, number>): void {
  for (const key in values) element.setAttribute(key, values[key]!.toFixed(3));
}

/** Colour matrix: black with an alpha of `green` × G + `blue` × B + `rest`. */
const alphaOf = (green: number, blue: number, rest: number): string => `${"0 ".repeat(16)}${green.toFixed(4)} ${blue.toFixed(4)} 0 ${rest.toFixed(4)}`;

function createBend(layer: HTMLElement): Bend {
  const { ring, pull } = waveMaps();
  const svg = add(layer, "svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" });
  const id = `rv-wave-${++count}`;
  const filter = add(svg, "filter", {
    id,
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    primitiveUnits: "userSpaceOnUse",
    "color-interpolation-filters": "sRGB",
  });
  const merge = (result: string, ...inputs: string[]) => {
    const node = add(filter, "feMerge", { result });
    for (const input of inputs) add(node, "feMergeNode", { in: input });
  };
  // Neutral grey = no shift; it also fills the area outside a map.
  add(filter, "feFlood", { "flood-color": "rgb(0,128,0)", result: "neutral" });
  // Browsers convert filter colours to the profile of the screen, so "grey = stay" is another grey on another monitor: on one
  // with a lower gamma everything jumped 4 px right and down. Alpha is never converted. So each map goes into alpha first
  // and is added up there, and across reads black: always half the scale to the right, which an offset takes back.
  const map = (href: string, name: string) => {
    const image = add(filter, "feImage", { href, preserveAspectRatio: "none", result: `${name}-map` });
    merge(`${name}-full`, "neutral", `${name}-map`);
    const toAlpha = (result: string) => add(filter, "feColorMatrix", { in: `${name}-full`, values: alphaOf(0, 0, 0.502), result: `${name}-${result}` });
    return { image, shift: toAlpha("shift"), smear: toAlpha("smear") };
  };
  const front = map(ring, "ring");
  const lean = map(pull, "pull");
  const sum = (part: string, rest: number) =>
    add(filter, "feComposite", { in: `ring-${part}`, in2: `pull-${part}`, operator: "arithmetic", k1: 0, k2: 1, k3: 1, k4: rest, result: part });
  sum("shift", -0.502);
  sum("smear", 0);
  // Each colour channel moves by its own amount, like light through glass.
  const displace = [0, 1, 2].map((channel) => {
    const moved = add(filter, "feDisplacementMap", {
      in: "SourceGraphic",
      in2: "shift",
      scale: 0,
      xChannelSelector: "R",
      yChannelSelector: "A",
      result: `away-${channel}`,
    });
    const back = add(filter, "feOffset", { in: `away-${channel}`, dx: 0, dy: 0, result: `moved-${channel}` });
    const rows = [0, 1, 2].map((row) => [0, 1, 2].map((column) => (row === channel && column === channel ? 1 : 0)).join(" ") + " 0 0");
    add(filter, "feColorMatrix", { in: `moved-${channel}`, values: `${rows.join(" ")} 0 0 0 1 0`, result: `channel-${channel}` });
    return [moved, back] as [Element, Element];
  });
  add(filter, "feBlend", { in: "channel-0", in2: "channel-1", mode: "screen", result: "two" });
  add(filter, "feBlend", { in: "two", in2: "channel-2", mode: "screen", result: "sharp" });
  const blur = add(filter, "feGaussianBlur", { in: "sharp", stdDeviation: 0.01, result: "blurred" });
  add(filter, "feComposite", { in: "blurred", in2: "smear", operator: "in", result: "soft" });
  merge("result", "sharp", "soft");
  return {
    id,
    filter,
    ring: front.image,
    pull: lean.image,
    ringShift: front.shift,
    pullShift: lean.shift,
    displace,
    blur,
    ringSmear: front.smear,
    pullSmear: lean.smear,
  };
}

/* ------------------------------------------------------------------------------------------------------------------------
 * The light
 * ----------------------------------------------------------------------------------------------------------------------*/
const CELL: Record<string, number> = { glow: 4, dither: 2, pixel: 3, custom: 3 };

function prepareGlow(wave: Wave, run: Run): Glow | undefined {
  const { host, width, height, views } = wave;
  const context = wave.glow?.context ?? document.createElement("canvas").getContext?.("2d");
  if (!context) return undefined;
  const { canvas } = context;
  const look = lookName(run.options.look ?? "dither");
  const cell = CELL[look]!;
  const radius = parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0;
  const key = `${width}x${height} ${look} ${radius}`;
  let glow = wave.glow;
  if (!glow || glow.key !== key) {
    if (!canvas.isConnected) {
      canvas.setAttribute("aria-hidden", "true");
      wave.layer.append(canvas);
    }
    const columns = (canvas.width = Math.ceil((width + 2 * MARGIN) / cell));
    const rows = (canvas.height = Math.ceil((height + 2 * MARGIN) / cell));
    const gaps = "#000 0 2px, transparent 0 3px";
    canvas.style.cssText =
      `position:absolute;left:${-MARGIN}px;top:${-MARGIN}px;max-width:none;pointer-events:none;width:${columns * cell}px;height:${rows * cell}px;` +
      (look === "glow" ? "filter:blur(4px)" : "image-rendering:pixelated") +
      (look === "pixel" ? `;mask:repeating-linear-gradient(90deg, ${gaps}) intersect, repeating-linear-gradient(${gaps})` : "");
    const total = columns * rows;
    glow = {
      context,
      key,
      look,
      cell,
      columns,
      rows,
      image: context.createImageData(columns, rows),
      aroundSource: new Float32Array(total),
      aroundMiddle: new Float32Array(total),
      edge: new Float32Array(total),
      table: new Float32Array(768),
      lit: false,
    };
    for (let i = 0; i < total; i++) {
      const x = ((i % columns) + 0.5) * cell - MARGIN - width / 2;
      const y = (((i / columns) | 0) + 0.5) * cell - MARGIN - height / 2;
      const a = Math.abs(x) - width / 2 + radius;
      const b = Math.abs(y) - height / 2 + radius;
      glow.aroundMiddle[i] = Math.atan2(y, x) / TAU;
      glow.edge[i] = Math.max(0, radius - Math.min(Math.max(a, b), 0) - Math.hypot(Math.max(a, 0), Math.max(b, 0)));
    }
  }
  for (let i = 0; i < glow.aroundSource.length; i++) {
    const x = ((i % glow.columns) + 0.5) * cell - MARGIN - run.x;
    const y = (((i / glow.columns) | 0) + 0.5) * cell - MARGIN - run.y;
    glow.aroundSource[i] = Math.atan2(y, x) / TAU;
  }
  // Light adds up on dark views and covers on light ones. One light view of the two is enough: added light is lost on white.
  const texts = views.map((view) => readColor(getComputedStyle(view).color)) as [Rgb, Rgb];
  const onLight = texts.find((text) => !isDarkSurface(text));
  glow.lit = onLight !== undefined;
  glow.table = paletteTable(resolvePalette(host, run.options.palette), !glow.lit, onLight ?? texts[0]);
  (wave.layer === host ? canvas : wave.layer).style.mixBlendMode = glow.lit ? "" : "screen";
  return glow;
}

const wobble = new Float32Array(256);
const wedge = new Float32Array(256);

function paintGlow(glow: Glow, run: Run, width: number, progress: number): void {
  const { columns, rows, cell, table, lit, look, aroundSource, aroundMiddle, edge } = glow;
  const { front, time, radiusX, radiusY } = run;
  const data = glow.image.data;
  const custom = typeof run.options.look === "function" ? run.options.look : undefined;
  const after = front < FRONT ? 1 : 1 - smooth((front - FRONT) / AFTERGLOW);
  // Light gathers at the source while it is pulled.
  const charge = clamp01(run.pull[0]) * (front < 0 ? 1 : Math.exp(-front * 5));
  const strength = front < 0 ? 0 : smooth(progress * 6) * (1 - smooth((progress - 0.8) / 0.2));
  const radius = (radiusX + radiusY) / 2;
  const behind = 30 + 34 * progress;
  const core = run.halfWidth * 0.7;
  const spread = (40 + 46 * charge) ** 2;
  const uneven = Math.min(1, (run.far * (1 - (1 - progress) ** 1.75)) / 170);
  for (let i = 0; i < 256; i++) {
    const a = (i / 256) * TAU;
    wobble[i] = 7 * Math.sin(a * 3 + time * 2.4) + 4 * Math.sin(a * 5 - time * 3.1);
    wedge[i] = 5 + 9 * (0.5 + 0.5 * Math.sin(a * 2 + time * 1.5)) + 7 * (0.5 + 0.5 * Math.sin(a * 3 - time * 1.9));
  }
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) * cell - MARGIN - run.y;
    const yy = (y / radiusY) ** 2;
    for (let column = 0; column < columns; column++) {
      const i = row * columns + column;
      const p = i * 4;
      const x = (column + 0.5) * cell - MARGIN - run.x;
      let onFront = 0;
      let ahead = 1e3;
      if (front >= 0) {
        ahead = (Math.sqrt((x / radiusX) ** 2 + yy) - 1) * radius + uneven * wobble[(aroundSource[i]! * 256) & 255]!;
        if (strength > 0.002 && ahead < 60 && ahead > -260) {
          const near = ahead > 0 ? ahead / 20 : ahead / behind;
          const trail = (ahead + behind * 1.5) / 34;
          onFront = strength * (Math.exp(-near * near) + 0.22 * Math.exp(-trail * trail));
        }
      }
      const inset = edge[i]!;
      let onEdge = 0;
      if (front >= 0 && after > 0.002 && inset < 46) {
        const q = inset / wedge[(aroundMiddle[i]! * 256) & 255]!;
        onEdge = after * clamp01((-ahead - 4) / 50) * 0.92 * Math.exp(-q * q);
      }
      let atSource = 0;
      if (charge > 0.01) {
        const dx = Math.max(0, Math.abs(x) - core);
        const q = (dx * dx + y * y) / spread;
        if (q < 5) atSource = charge * 0.62 * Math.exp(-q);
      }
      const sum = onFront + onEdge + atSource;
      if (sum < 0.012) {
        data[p + 3] = 0;
        continue;
      }
      const c1 = ((fraction(aroundSource[i]! - ahead * 0.0045 - time * 0.09 + 9) * 255) | 0) * 3;
      const c2 = ((fraction(aroundMiddle[i]! + inset * 0.006 - time * 0.07 + 9) * 255) | 0) * 3;
      const c3 = ((fraction(x * 0.0022 + 0.1 - time * 0.09 + 9) * 255) | 0) * 3;
      const alpha = sum > 1 ? 1 : sum;
      const hot = lit ? 0.16 + 0.3 * onFront * onFront : 0.62 * alpha * alpha * alpha;
      for (let j = 0; j < 3; j++) {
        const color = (table[c1 + j]! * onFront + table[c2 + j]! * onEdge + table[c3 + j]! * atSource) / sum;
        data[p + j] = color + (255 - color) * hot;
      }
      data[p + 3] =
        255 *
        (custom
          ? clamp01(custom(alpha, column, row, time))
          : look === "dither"
            ? alpha > BAYER[(row & 3) * 4 + (column & 3)]! * 0.92 + 0.04
              ? 0.4 + 0.6 * alpha
              : 0
            : look === "pixel"
              ? Math.ceil(alpha * 6 - 0.4) / 6
              : alpha * (lit ? 0.84 : 0.96));
    }
  }
  glow.context.putImageData(glow.image, 0, 0);
}

/* ------------------------------------------------------------------------------------------------------------------------
 * One wave
 * ----------------------------------------------------------------------------------------------------------------------*/
function waveOf(host: HTMLElement): Wave | undefined {
  const known = waves.get(host);
  if (known) return known;
  const content = host.querySelector<HTMLElement>(":scope > [data-wave-content]");
  const views = content ? [...content.querySelectorAll<HTMLElement>(":scope > [data-wave-view]")] : [];
  if (!content || views.length !== 2) return undefined;
  const wave: Wave = {
    host,
    content,
    views: views as unknown as [HTMLElement, HTMLElement],
    layer: host.querySelector<HTMLElement>(":scope > [data-wave-light]") ?? host,
    run: undefined,
    queued: undefined,
    asked: undefined,
    isAttached: false,
    width: 0,
    height: 0,
    bleed: 0,
    clock: 0,
    timer: undefined,
    bend: undefined,
    glow: undefined,
  };
  waves.set(host, wave);
  return wave;
}

const isToShown = (wave: Wave): boolean => wave.views[0].hasAttribute("inert");
const shownView = (wave: Wave): HTMLElement => wave.views[isToShown(wave) ? 1 : 0];
const hiddenView = (wave: Wave): HTMLElement => wave.views[isToShown(wave) ? 0 : 1];

function flip(wave: Wave): void {
  const to = isToShown(wave);
  wave.views[0].toggleAttribute("inert", !to);
  wave.views[1].toggleAttribute("inert", to);
}

/** Changes the views and tells the owner; `false`: the owner did not accept. */
function swap(wave: Wave, options: WaveOptions): boolean {
  const old = shownView(wave);
  const focused = document.activeElement as HTMLElement | null;
  const hadFocus = old.contains(focused);
  flip(wave);
  if (options.onSwap?.() === false) {
    flip(wave);
    wave.asked = { x: options.x, y: options.y, halfWidth: options.halfWidth };
    if (hadFocus) moveFocus(focused);
    return false;
  }
  wave.asked = undefined;
  // Focus inside the view that just went away moves to the one that replaced it, not to the page.
  if (hadFocus) moveFocus(shownView(wave));
  return true;
}

function clearStyles(wave: Wave): void {
  for (const name of ["filter", "transform", "transform-origin"]) wave.content.style.removeProperty(name);
  for (const view of wave.views) for (const name of ["mask-image", "filter", "transform"]) view.style.removeProperty(name);
}

function endRun(wave: Wave): void {
  clearTimeout(wave.timer);
  clearStyles(wave);
  const glow = wave.glow;
  glow?.context.clearRect(0, 0, glow.columns, glow.rows);
  wave.host.removeAttribute("data-waving");
  wave.run = undefined;
}

/** Changes the views with a plain fade: no pull, no front. */
function fade(wave: Wave, options: WaveOptions): void {
  if (!swap(wave, options)) return;
  const { host } = wave;
  host.setAttribute("data-waving", "");
  const done = () => {
    if (!wave.run) host.removeAttribute("data-waving");
  };
  const view = shownView(wave);
  if (typeof view.animate !== "function") return done();
  view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE }).finished.then(done, done);
}

/** A front that waits for a frame gets one or the views change without it: the change itself never waits for a hidden tab. */
function watchFrames(wave: Wave, run: Run): void {
  clearTimeout(wave.timer);
  wave.timer = setTimeout(() => {
    if (wave.run !== run || run.held || run.off || run.front >= 0) return;
    swap(wave, run.options);
    endRun(wave);
  }, NO_FRAME);
}

function begin(wave: Wave, options: WaveOptions, pull: [number, number] = [0, 0]): void {
  const { host, content } = wave;
  measure(wave);
  const { width, height, bleed } = wave;
  const { x, y, halfWidth = 0 } = options;
  const far = Math.max(...[0, width].flatMap((cx) => [0, height].map((cy) => Math.hypot(Math.max(0, Math.abs(cx - x) - halfWidth * 0.6) / 0.88, cy - y))));
  const dx = x - width / 2;
  const dy = y - height / 2;
  const away = Math.hypot(dx, dy);
  const lean = clamp01(away / (Math.min(width, height) * 0.35));
  const leanX = away ? Math.abs(dx / away) * lean : 0;
  const leanY = away ? Math.abs(dy / away) * lean : 0;
  light ??= /apple/i.test(navigator.vendor);
  const run: Run = {
    options,
    x,
    y,
    halfWidth,
    far: far + 90,
    leanX,
    leanY,
    time: 0,
    front: -1,
    pull,
    held: options.held === true,
    off: false,
    light,
    settled: false,
    radiusX: 1,
    radiusY: 1,
  };
  wave.run = run;
  host.setAttribute("data-waving", "");
  // The content grows from the side opposite to the source.
  content.style.transformOrigin = `${width - x + bleed}px ${height - y + bleed}px`;
  wave.glow = prepareGlow(wave, run);
  if (!light) {
    wave.bend ??= createBend(wave.layer);
    // Room on the right for the fixed part of the displacement.
    set(wave.bend.filter, { width: 1 + ROOM / (width + 2 * bleed) });
    content.style.filter = `url(#${wave.bend.id})`;
  }
  if (!run.held) watchFrames(wave, run);
  wave.clock = 0;
  if (wave.isAttached) return wakeDrawing(host);
  wave.isAttached = true;
  startDrawing(host, {
    interval: 0,
    draw: () => drawWave(wave),
    resize(nextWidth, nextHeight) {
      if (nextWidth === wave.width && nextHeight === wave.height) return;
      measure(wave);
      if (wave.run) wave.glow = prepareGlow(wave, wave.run);
    },
  });
}

/** Reads the boxes once per wave (and after a resize), never inside a frame. */
function measure(wave: Wave): void {
  wave.width = wave.host.clientWidth;
  wave.height = wave.host.clientHeight;
  wave.bleed = (wave.content.offsetWidth - wave.width) / 2;
}

/** One frame: the clock, late frames, then the picture. `false` when the host is at rest. */
function drawWave(wave: Wave): boolean {
  if (!wave.run) return false;
  const now = Number(document.timeline?.currentTime ?? performance.now());
  const gap = wave.clock ? now - wave.clock : 0;
  wave.clock = now;
  if (!light && !document.hidden) {
    late = gap > LATE_FRAME ? late + 1 : Math.max(0, late - 0.25);
    if (late >= LATE_LIMIT) light = true;
  }
  return stepWave(wave, wave.run, Math.min(0.05, gap / 1000));
}

function stepWave(wave: Wave, run: Run, delta: number): boolean {
  run.time += delta;
  // Rubber: gives quickly, then resists. Let go: it snaps back and passes its rest once.
  for (let i = 0; i < 2; i++) {
    const free = run.front >= 0 || run.off;
    const h = delta / 2;
    run.pull[1] += (((free ? 0 : 1) - run.pull[0]) * (free ? 300 : 210) - run.pull[1] * (free ? 14 : 27)) * h;
    run.pull[0] += run.pull[1] * h;
  }
  if (run.front >= 0) run.front += delta / Math.max(0.1, run.options.duration ?? 1);
  else if (!run.held && !run.off && run.time > PULL) {
    if (swap(wave, run.options)) run.front = 0;
    else run.off = true;
  }
  if (wave.run !== run) return wave.run !== undefined; // the owner disposed or restarted it in `onSwap`
  if (run.off && Math.abs(run.pull[0]) < 0.004 && Math.abs(run.pull[1]) < 0.05) {
    endRun(wave);
    return false;
  }
  const progress = clamp01(run.front / FRONT);
  if (progress < 1) bendContent(wave, run, progress);
  else if (!run.settled) {
    run.settled = true;
    clearStyles(wave);
    if (wave.queued) return startQueued(wave);
  }
  if (wave.glow) paintGlow(wave.glow, run, wave.width, progress);
  if (run.front < FRONT + AFTERGLOW) return true;
  endRun(wave);
  return false;
}

function bendContent(wave: Wave, run: Run, progress: number): void {
  const { content } = wave;
  const pull = run.pull[0];
  const gone = run.front >= 0;
  const reach = gone ? run.far * (1 - (1 - progress) ** 1.75) : 0;
  const force = gone ? smooth(progress * 9) * (1 - smooth((progress - 0.6) / 0.4)) : 0;
  // Wherever the wave starts, content moves up and down only: moved across, every line of text would squeeze and spread again.
  content.style.transform = `scaleY(${(1 + 0.085 * run.leanY * pull).toFixed(4)})`;
  const rx = (run.radiusX = Math.max(1, run.halfWidth * 0.6 * smooth(progress * 5) + reach * 0.88));
  const ry = (run.radiusY = Math.max(1, reach));
  const x = run.x + wave.bleed;
  const y = run.y + wave.bleed;
  const shown = shownView(wave);
  if (gone) {
    const a = Math.max(1, rx - 6);
    const b = Math.max(1, ry - 6);
    const solid = (100 * Math.max(0, 1 - 86 / b)).toFixed(1);
    shown.style.maskImage = `radial-gradient(${a.toFixed(1)}px ${b.toFixed(1)}px at ${x}px ${y}px,#000 ${solid}%,transparent)`;
  }
  if (run.light) {
    const tension = clamp01(pull);
    if (!gone) {
      shown.style.filter = tension > 0.02 ? `blur(${(2.4 * tension).toFixed(2)}px)` : "";
      return;
    }
    const old = hiddenView(wave);
    old.style.filter = "";
    shown.style.filter = force > 0.02 ? `blur(${(5 * force).toFixed(2)}px)` : "";
    const grow = (amount: number) => `scaleY(${(1 + amount).toFixed(4)})`;
    shown.style.transform = grow(0.05 * (1 - smooth(progress * 1.3)));
    old.style.transform = grow(0.05 * smooth(progress * 2));
    return;
  }
  const bend = wave.bend!;
  const ratio = devicePixelRatio || 1;
  const sx = rx / 0.7;
  const sy = ry / 0.7;
  // The maps are read before the offset takes the fixed part back, so they sit that much further right.
  const mapX = x + 43;
  set(bend.ring, { x: mapX - sx, y: y - sy, width: 2 * sx, height: 2 * sy });
  const size = run.far * 1.15;
  set(bend.pull, { x: mapX - size, y: y - size, width: 2 * size, height: 2 * size });
  const ring = 0.7 * force;
  const lean = 0.2 * pull;
  bend.ringShift.setAttribute("values", alphaOf(ring, 0, 0.502 * (1 - ring)));
  bend.pullShift.setAttribute("values", alphaOf(lean, 0, 0.502 * (1 - lean)));
  const split = 0.11 * Math.max(Math.abs(pull), force);
  bend.displace.forEach(([move, back], i) => {
    // Whole device pixels, so the way there and back cancel out exactly.
    const half = Math.round(43 * (1 + (i - 1) * split) * ratio) / ratio;
    set(move, { scale: 2 * half });
    // Alpha has no exact middle (128 of 255): on a dense screen the difference rounds up to one pixel.
    set(back, { dx: -half, dy: Math.round(2 * half * (128 / 255 - 0.5) * ratio) / ratio });
  });
  const tension = clamp01(pull);
  const even = 0.01 + 8 * force + 1.2 * tension * (1 - force);
  bend.blur.setAttribute("stdDeviation", `${(even + 7 * tension * run.leanX).toFixed(2)} ${(even + 7 * tension * run.leanY).toFixed(2)}`);
  bend.ringSmear.setAttribute("values", alphaOf(0, force, 0));
  bend.pullSmear.setAttribute("values", alphaOf(0, clamp01(tension * 1.4), 0));
}

function restart(wave: Wave, options: WaveOptions): void {
  if (wave.glow) fadeSnapshot(wave.glow.context.canvas, FADE);
  endRun(wave);
  begin(wave, options);
}

function startQueued(wave: Wave): boolean {
  const { options, to } = wave.queued!;
  wave.queued = undefined;
  if (to !== undefined && to === isToShown(wave)) return true;
  restart(wave, options);
  return true;
}

/* ------------------------------------------------------------------------------------------------------------------------
 * Public API
 * ----------------------------------------------------------------------------------------------------------------------*/
/**
 * Starts a wave to the other view. `held`: pulls until `releaseWave` or `cancelWave`. While a front crosses the host a new
 * wave waits for it (a held one is refused). Returns `false` when nothing started now.
 */
export function startWave(host: HTMLElement, options: WaveOptions): boolean {
  const wave = waveOf(host);
  if (!wave) return false;
  if (prefersStill()) {
    if (options.held) return false;
    if (wave.run) endRun(wave);
    fade(wave, options);
    return true;
  }
  const { run } = wave;
  if (!run) {
    begin(wave, options);
    return true;
  }
  if (run.off) {
    // Pressed again while it springs back: pull on from where it is.
    clearStyles(wave);
    begin(wave, options, run.pull);
    return true;
  }
  if (run.front >= FRONT) {
    restart(wave, options);
    return true;
  }
  if (options.held || run.front < 0) return false;
  // Two waiting changes cancel each other out. If the first one came from the owner, the owner hears of the second.
  if (!wave.queued) wave.queued = { options };
  else if (wave.queued.to === undefined || options.onSwap?.() !== false) wave.queued = undefined;
  return false;
}

/** Lets go of a held wave: the front leaves and the views change. `false` when nothing is held. */
export function releaseWave(host: HTMLElement): boolean {
  const wave = waves.get(host);
  const run = wave?.run;
  if (!wave || !run?.held) return false;
  run.held = false;
  run.off = false;
  watchFrames(wave, run);
  return true;
}

/** Calls a held wave off: the content springs back. `releaseWave` in the same task still wins. */
export function cancelWave(host: HTMLElement): void {
  const run = waves.get(host)?.run;
  if (run?.held) run.off = true;
}

/** A front is crossing the host or the content is being pulled. The colour that stays on the edges does not count. */
export function isWaveBusy(host: HTMLElement): boolean {
  const run = waves.get(host)?.run;
  return run !== undefined && !run.off && run.front < FRONT;
}

/**
 * Follows a state that changed outside the wave: brings the "to" (`true`) or the "from" view (`false`) with a wave from the
 * press that asked for it, else from `origin`. Does nothing when that view is shown already.
 */
export function syncWave(host: HTMLElement, isActive: boolean, options: SyncWaveOptions = {}): void {
  const wave = waveOf(host);
  if (!wave) return;
  const { run } = wave;
  if (isToShown(wave) === isActive) {
    wave.queued = undefined;
    // On its way to the other view, without a press behind it: turn back.
    if (run && run.front < 0 && !run.held && !run.options.onSwap) run.off = true;
    return;
  }
  if (run && run.front < 0 && !run.off) {
    // Already pulling there: go now, the owner knows.
    run.options = { ...run.options, onSwap: undefined };
    run.held = false;
    watchFrames(wave, run);
    return;
  }
  const { origin, ...look } = options;
  const next: WaveOptions = { ...look, ...(wave.asked ?? waveOriginOf(host, origin)) };
  if (run && run.front >= 0 && run.front < FRONT) {
    wave.queued = { options: next, to: isActive };
    return;
  }
  if (!canBeSeen(host)) {
    if (run) endRun(wave);
    swap(wave, next);
    return;
  }
  startWave(host, next);
}

/** Removes the filter, the light and every listener of `host`; the views stay as they are. */
export function stopWave(host: HTMLElement): void {
  const wave = waves.get(host);
  if (!wave) return;
  waves.delete(host);
  wave.queued = undefined;
  endRun(wave);
  stopDrawing(host);
  wave.glow?.context.canvas.remove();
  if (wave.bend) document.getElementById(wave.bend.id)?.parentElement?.remove();
  if (wave.layer !== host) wave.layer.style.removeProperty("mix-blend-mode");
}

/** The middle of `element` (a button inside the host) as the source of a wave. */
export function waveSourceOf(host: HTMLElement, element: Element): WaveSource {
  const box = host.getBoundingClientRect();
  const own = element.getBoundingClientRect();
  return {
    x: own.left - box.left - host.clientLeft + own.width / 2,
    y: own.top - box.top - host.clientTop + own.height / 2,
    halfWidth: own.width / 2,
  };
}

/** A named point or a share of the box as the source of a wave. */
export function waveOriginOf(host: HTMLElement, origin: WaveOrigin = "center"): WaveSource {
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (typeof origin === "object") return { x: origin.x * width, y: origin.y * height };
  const rtl = getComputedStyle(host).direction === "rtl";
  return {
    x: origin === "start" || origin === "end" ? ((origin === "start") === rtl ? width : 0) : width / 2,
    y: origin === "top" ? 0 : origin === "bottom" ? height : height / 2,
  };
}

function canBeSeen(host: HTMLElement): boolean {
  if (document.hidden) return false;
  const box = host.getBoundingClientRect();
  return box.width > 0 && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
}
