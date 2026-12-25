// The cell painter behind the attachable effects. A field says how strong the light is at a
// distance and position (`fields.ts`, `orb.ts`); this module turns that into soft light, dithered dots or pixels on a small
// canvas, and blends every change (shown / hidden, motion, status, palette, theme, look) with springs instead of cutting.
//
// Two canvases per layer: the sharp cells on top and, under them, a blurred copy that gives dots a halo (CSS filter). A field
// with a `rim` gets a third one at device resolution: a hairline drawn in cells turns every rounded corner into stairs.
import { clamp01, type Drawing, drawingOf, fraction, prefersStill, rests, spring, startDrawing, stopDrawing, wakeDrawing } from "./loop.ts";
import type { OrbFigure } from "./orb.ts";
import { type EffectPalette, type EffectPalettes, isDarkSurface, isPair, livePalette, readColor, resolvePalette, type Rgb } from "./palette.ts";
import type { VoiceSource } from "../voice/index.ts";

/** How the light is drawn. A function receives the strength (0–1), the cell's column and row and the time in seconds, and
 *  returns the opacity of that cell (0–1). */
export type EffectLook = "glow" | "dither" | "pixel" | EffectLookFunction;
export type EffectLookFunction = (strength: number, x: number, y: number, time: number) => number;
export type EffectMotion = "rotate" | "pulse" | "voice" | "none";
export type EffectStatus = "active" | "thinking" | "success" | "error";

export interface EffectOptions {
  /** @default "dither" */
  look?: EffectLook;
  /** A name, CSS colours in order, or one list for dark and one for light surfaces. @default "spectrum" */
  palette?: EffectPalette | EffectPalettes;
  motion?: EffectMotion;
  /** `"success"` and `"error"` tint the light, then let it fade. @default "active" */
  status?: EffectStatus;
  /** Reach of the light. @default 1 */
  size?: number;
  /** @default 1 */
  speed?: number;
  /** Dot size factor of the dither and pixel looks. @default 1 */
  dotSize?: number;
  /** Fades in and out. @default true */
  isActive?: boolean;
  /** Holds the motion; changes still blend. @default false */
  isPaused?: boolean;
  /** Level to follow, read once per drawn frame. Without it `"voice"` breathes quietly. */
  voice?: VoiceSource;
  /** Named state of fields that have some (the orb). */
  state?: string;
  /** Another shape for the orb, from `@rivetjs/cdk/effects/orb-shapes`. */
  figure?: OrbFigure;
}

/** What a field reads while it draws one frame. */
export interface EffectFrame {
  /** Layer size in CSS px. */
  width: number;
  height: number;
  /** Seconds of motion so far (stands still while paused). */
  time: number;
  /** Seconds since the last frame; 0 while paused. */
  delta: number;
  size: number;
  /** Soft light (no dots). */
  soft: boolean;
  dark: boolean;
  /** Presence, 0–1. */
  active: number;
  /** Status tint, 0–1. */
  tone: number;
  /** Thinking, 0–1. */
  thinking: number;
  /** Accumulated rotation in turns. */
  turn: number;
  /** Weight of each motion; a change blends them. */
  motion: Record<EffectMotion, number>;
  state: string;
  figure: OrbFigure | undefined;
  /** Cells of the dot looks across and down, and their size in px. */
  columns: number;
  rows: number;
  cell: number;
  /** Smoothed voice level, 0–1. */
  level: number;
  /** Smoothed voice band at `u` (0 low – 1 high). */
  band(u: number): number;
  table: Float32Array;
  /** Set by the field for the cell just computed: position in the palette, any number. */
  hue: number;
}

export interface FieldProgram {
  /** What `distance` / `position` mean: px from the nearest edge + turn around the box, px from the bottom + 0–1 across, or
   *  share of the width from the centre + turn around it. */
  origin: "edge" | "bottom" | "center";
  /** Cells further away than this many px are never computed. */
  reach?(size: number, soft: boolean): number;
  /** Advances the field's own springs; `true` while they move. `still`: jump to the end. */
  step?(frame: EffectFrame, delta: number, still: boolean): boolean;
  /** Prepares one frame and returns the strength of a cell; `index` counts the cells row by row. */
  start(frame: EffectFrame): (distance: number, position: number, index: number) => number;
  /** Strength of a smooth 1 px line along the box edge, by turn around it. Read after `start` for the same frame. */
  rim?(frame: EffectFrame): (position: number) => number;
  /** Draws the soft look itself (paths instead of cells). */
  paintSoft?(frame: EffectFrame, sharp: CanvasRenderingContext2D, under: CanvasRenderingContext2D): void;
  /** Shortest time between two frames in ms, read before each one. @default 30 frames a second */
  interval?(): number;
  /** Cell size of the soft look. @default 1.5 */
  softCell?: number;
}
/** Creates the state of one attached effect. */
export type EffectField = () => FieldProgram;

/** 4 × 4 ordered dither thresholds. */
export const BAYER: readonly number[] = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((x) => (x + 0.5) / 16);
const MAX_CELLS = 40_000;
/** Strength of the soft look on light surfaces, where 1 is the dark one. */
const SOFT_LIGHT = 0.6;
const REST_BANDS = [0.3, 0.38, 0.34, 0.28, 0.2];
const TONES: Record<"success" | "error", Rgb> = { success: [22, 163, 90], error: [217, 38, 52] };
const MOTIONS: readonly EffectMotion[] = ["rotate", "pulse", "voice", "none"];

const sparkle = (i: number, tick: number) => fraction(Math.sin(i * 12.9898 + tick * 78.233) * 43758.5453);
/** Attribute the stylesheet keys blur / pixel rendering on. */
export const lookName = (look: EffectLook): string => (typeof look === "function" ? "custom" : look);

/** A canvas that fills its layer; `undefined` where there is no 2D context (tests, blocked canvas). */
export function layerCanvas(layer: HTMLElement): CanvasRenderingContext2D | undefined {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext?.("2d");
  if (!context) return undefined;
  // Inline, not in a stylesheet: without it the canvases of a layer would stack below each other.
  Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", maxWidth: "none" });
  layer.append(canvas);
  return context;
}

/** Styles a look cannot do without: hard cells, their own blurred halo below, gaps between pixels. `"glow"` clears them. */
export function styleCells(canvas: HTMLCanvasElement, look: string, cell: number): void {
  const { style } = canvas;
  const dots = look !== "glow";
  const under = "under" in canvas.dataset;
  style.imageRendering = dots && !under ? "pixelated" : "";
  style.filter = dots && under ? "blur(9px)" : "";
  style.opacity = dots && under ? "0.65" : "";
  const lines = `#000 0 ${cell * 0.67}px, transparent 0 ${cell}px`;
  style.mask = look === "pixel" && !under ? `repeating-linear-gradient(90deg, ${lines}) intersect, repeating-linear-gradient(${lines})` : "";
}

/** Fades a snapshot of `canvas` out over whatever is drawn next, so a new look is a cross-fade. */
export function fadeSnapshot(canvas: HTMLCanvasElement, duration = 500): void {
  if (!canvas.width || !canvas.isConnected || typeof canvas.animate !== "function" || prefersStill()) return;
  const copy = canvas.cloneNode() as HTMLCanvasElement;
  copy.getContext("2d")?.drawImage(canvas, 0, 0);
  copy.dataset.snapshot = "";
  canvas.after(copy);
  const done = () => copy.remove();
  copy.animate([{ opacity: getComputedStyle(canvas).opacity }, { opacity: 0 }], { duration, easing: "ease-in-out", fill: "both" }).finished.then(done, done);
  canvas.animate([{ opacity: 0 }, {}], { duration, easing: "ease-in-out" });
}

interface CellDrawing extends Drawing {
  field: EffectField;
  update(options: EffectOptions): void;
}

/** Attaches `field` to `layer`, or updates it when it is attached already. Call it again with new options at any time. */
export function drawEffect(layer: HTMLElement, field: EffectField, options: EffectOptions = {}): void {
  const current = drawingOf(layer) as CellDrawing | undefined;
  if (current?.field === field) return current.update(options);
  stopEffect(layer);
  const drawing = createCells(layer, field, options);
  if (drawing) startDrawing(layer, drawing);
}

/** Detaches the effect of `layer` and removes its canvases. */
export function stopEffect(layer: HTMLElement): void {
  stopDrawing(layer);
}

function createCells(layer: HTMLElement, field: EffectField, first: EffectOptions): CellDrawing | undefined {
  const under = layerCanvas(layer);
  const sharp = under && layerCanvas(layer);
  if (!under || !sharp) return undefined;
  under.canvas.dataset.under = "";

  let options = first;
  const program = field();
  const line = program.rim && layerCanvas(layer);
  if (line) line.canvas.dataset.rim = "";
  const palette = livePalette();
  const active: [number, number] = [0, 0];
  const tone: [number, number] = [0, 0];
  const thinking: [number, number] = [0, 0];
  const weights = Object.fromEntries(MOTIONS.map((m) => [m, [m === (first.motion ?? "none") ? 1 : 0, 0]])) as Record<EffectMotion, [number, number]>;
  const bands = [0, 0, 0, 0, 0];
  let toneColor: Rgb = TONES.success;
  let status: EffectStatus | undefined;
  let statusTime = 0;
  let checkedAt = 0;
  let stale = true;
  let clock = 0;

  // Geometry of the cells that can light up, rebuilt on resize and look / size changes.
  let builtFor = "";
  let radius = 0;
  let look = "";
  let columns = 0;
  let rows = 0;
  let count = 0;
  let cells = new Uint32Array(0);
  let distances = new Float32Array(0);
  let positions = new Float32Array(0);
  let thresholds = new Float32Array(0);
  let image: ImageData | undefined;

  const frame: EffectFrame = {
    width: 0,
    height: 0,
    time: 0,
    delta: 0,
    size: 1,
    soft: false,
    dark: false,
    active: 0,
    tone: 0,
    thinking: 0,
    turn: 0,
    motion: { rotate: 0, pulse: 0, voice: 0, none: 0 },
    state: "",
    figure: undefined,
    columns: 0,
    rows: 0,
    cell: 1,
    level: 0,
    band(u) {
      const p = u <= 0 ? 0 : u >= 1 ? 3.999 : u * 4 * 0.99999;
      const i = p | 0;
      const q = p - i;
      return bands[i]! + (bands[i + 1]! - bands[i]!) * q * q * (3 - 2 * q);
    },
    table: palette.table,
    hue: 0,
  };

  function build(): void {
    const { width, height } = frame;
    const nextLook = options.look ?? "dither";
    const size = options.size ?? 1;
    const dot = options.dotSize ?? 1;
    const name = lookName(nextLook);
    const key = `${width}x${height} ${name} ${size} ${dot}`;
    if (key === builtFor || !width || !height) return;
    if (look && look !== name) {
      fadeSnapshot(under!.canvas);
      fadeSnapshot(sharp!.canvas);
    }
    builtFor = key;
    look = name;
    layer.dataset.look = name;
    const soft = (frame.soft = name === "glow");
    const reach = program.reach?.(size, soft) ?? Infinity;
    const custom = soft && program.paintSoft;
    let cell = custom ? 1 / Math.min(2, devicePixelRatio || 1) : soft ? (program.softCell ?? 1.5) : (name === "dither" ? 2 : 3) * Math.max(0.5, dot);
    if (!custom) {
      const lit = program.origin === "edge" ? Math.min(width * height, 2 * (width + height) * reach) : width * Math.min(height, reach);
      const most = lit / (cell * cell);
      if (most > MAX_CELLS) cell *= Math.sqrt(most / MAX_CELLS);
      if (!soft) cell = Math.ceil(cell * 2) / 2;
    }
    columns = Math.ceil(width / cell);
    rows = Math.ceil(height / cell);
    frame.columns = columns;
    frame.rows = rows;
    frame.cell = cell;
    layer.style.setProperty("--effect-cell", `${cell}px`);
    for (const { canvas } of [under!, sharp!]) {
      canvas.width = columns;
      canvas.height = rows;
      canvas.style.width = `${columns * cell}px`;
      canvas.style.height = `${rows * cell}px`;
      canvas.style.top = program.origin === "bottom" ? `${height - rows * cell}px` : "0px";
      styleCells(canvas, name, cell);
    }
    if (line) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      line.canvas.width = Math.round(width * ratio);
      line.canvas.height = Math.round(height * ratio);
      line.canvas.style.width = line.canvas.style.height = "100%";
    }
    count = 0;
    image = undefined;
    if (custom) return;
    image = sharp!.createImageData(columns, rows);
    const total = columns * rows;
    cells = new Uint32Array(total);
    distances = new Float32Array(total);
    positions = new Float32Array(total);
    thresholds = new Float32Array(total);
    radius = Math.min(parseFloat(getComputedStyle(layer).borderTopLeftRadius) || 0, width / 2, height / 2);
    const reachShare = reach / width;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const px = (x + 0.5) * cell - width / 2;
        const py = (y + 0.5) * cell - height / 2;
        let distance: number;
        let position: number;
        if (program.origin === "center") {
          distance = Math.hypot(px, py) / width;
          if (distance > reachShare) continue;
          position = fraction(Math.atan2(py, px) / (2 * Math.PI));
        } else if (program.origin === "bottom") {
          distance = (rows - y - 0.5) * cell;
          if (distance > reach) continue;
          position = clamp01(px / width + 0.5);
        } else {
          const qx = Math.abs(px) - width / 2 + radius;
          const qy = Math.abs(py) - height / 2 + radius;
          distance = Math.max(0, radius - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0));
          if (distance > reach) continue;
          position = fraction(Math.atan2(py / height, px / width) / (2 * Math.PI));
        }
        cells[count] = y * columns + x;
        distances[count] = distance;
        positions[count] = position;
        thresholds[count++] = BAYER[(y & 3) * 4 + (x & 3)]!;
      }
    }
  }

  function follow(delta: number, still: boolean): void {
    const read = options.voice?.();
    let sum = 0;
    for (let i = 0; i < 5; i++) {
      const target = still || !read ? REST_BANDS[i]! * (still ? 1 : 0.8 + 0.2 * Math.sin(frame.time * 1.3 + i * 0.7)) : clamp01(read.bands[i] ?? read.level);
      const now = bands[i]!;
      // Rises fast, falls slowly, like a level meter.
      const next = still ? target : now + (target - now) * (1 - Math.exp(-delta * (target > now ? 26 : 6.5)));
      bands[i] = next;
      sum += next;
    }
    frame.level = sum / 5;
  }

  function paint(): void {
    const { table, tone: tint, dark, soft, time } = frame;
    if (!image) {
      program.paintSoft?.(frame, sharp!, under!);
      return;
    }
    const data = image.data;
    const strengthOf = program.start(frame);
    const custom = typeof options.look === "function" ? options.look : undefined;
    const pixel = look === "pixel";
    const mono = options.palette === "mono";
    const edge = program.origin === "edge";
    const tick = Math.floor(time * 7);
    for (let n = 0; n < count; n++) {
      const i = cells[n]!;
      let v = strengthOf(distances[n]!, positions[n]!, i);
      const p = i * 4;
      if (v <= 0.004) {
        data[p + 3] = 0;
        continue;
      }
      if (v > 1) v = 1;
      if (soft) {
        // On white the same light reads as paint: keep it a tint.
        if (!dark) v = Math.max(0, v - 0.05) * SOFT_LIGHT;
      } else {
        const near = v > 0.015;
        const column = i % columns;
        const row = (i / columns) | 0;
        if (custom) v = clamp01(custom(v, column, row, time));
        else if (pixel) v = v < 0.09 ? 0 : Math.ceil(v * 5) / 5;
        else v = v * 1.1 > thresholds[n]! ? (dark ? 0.5 + 0.5 * v : 0.72 + 0.28 * v) * ((column + row) & 1 ? 1 : 0.82) : 0;
        if (!v && near && !custom && sparkle(i, tick) < 0.012) v = (dark ? 0.75 : 0.9) * frame.active;
        if (!v) {
          data[p + 3] = 0;
          continue;
        }
      }
      const c = ((fraction(frame.hue) * 255) | 0) * 3;
      const hot = !dark || mono ? 0 : soft ? Math.max(0, v - 0.75) * 1.6 : Math.max(0, v - 0.62) * (edge ? 0.3 : 1);
      for (let j = 0; j < 3; j++) {
        const q = tint > 0.002 ? table[c + j]! + (toneColor[j]! - table[c + j]!) * tint : table[c + j]!;
        data[p + j] = q + (255 - q) * hot;
      }
      data[p + 3] = v * 255;
    }
    sharp!.putImageData(image, 0, 0);
    if (!soft) {
      under!.clearRect(0, 0, columns, rows);
      under!.drawImage(sharp!.canvas, 0, 0);
    }
  }

  /** One anti-aliased stroke, coloured by a conic gradient sampled from the field. */
  function paintRim(): void {
    if (!line) return;
    const { width, height, table, tone: tint } = frame;
    const strengthOf = program.rim!(frame);
    const ratio = line.canvas.width / width;
    line.setTransform(ratio, 0, 0, ratio, 0, 0);
    line.clearRect(0, 0, width, height);
    const stroke = line.createConicGradient(0, width / 2, height / 2);
    for (let i = 0; i <= 96; i++) {
      const position = i / 96;
      const alpha = clamp01(strengthOf(position)) * (frame.soft && !frame.dark ? 0.7 : 1);
      const c = ((fraction(frame.hue) * 255) | 0) * 3;
      const [r, g, b] = [0, 1, 2].map((j) => (table[c + j]! + (toneColor[j]! - table[c + j]!) * tint) | 0);
      // Positions run around the box, not around a circle: map back to the angle the gradient uses.
      const angle = i === 96 ? 1 : fraction(Math.atan2(Math.sin(position * 2 * Math.PI) * height, Math.cos(position * 2 * Math.PI) * width) / (2 * Math.PI));
      stroke.addColorStop(angle, `rgb(${r} ${g} ${b} / ${alpha.toFixed(3)})`);
    }
    line.strokeStyle = stroke;
    line.lineWidth = 1;
    line.beginPath();
    line.roundRect(0.5, 0.5, width - 1, height - 1, Math.max(0, radius - 0.5));
    line.stroke();
  }

  function clear(): void {
    line?.clearRect(0, 0, frame.width, frame.height);
    sharp!.clearRect(0, 0, columns || 1, rows || 1);
    under!.clearRect(0, 0, columns || 1, rows || 1);
  }

  return {
    field,
    get interval() {
      return program.interval?.() ?? 1000 / 30;
    },
    update(next) {
      options = next;
      stale = true;
      wakeDrawing(layer);
    },
    recheck() {
      stale = true;
    },
    resize(width, height) {
      frame.width = width;
      frame.height = height;
    },
    draw(delta) {
      const still = prefersStill();
      const paused = options.isPaused === true;
      const speed = options.speed ?? 1;
      const nextStatus = options.status ?? "active";
      if (nextStatus !== status) {
        status = nextStatus;
        statusTime = 0;
        if (status === "success" || status === "error") {
          const own = getComputedStyle(layer).getPropertyValue(`--effect-${status}`).trim();
          toneColor = own ? readColor(own, TONES[status]) : TONES[status];
        }
      }
      const done = status === "success" || status === "error";
      clock += delta;
      statusTime += delta;
      // The theme can change without telling us: look at the host's text colour twice a second.
      if (stale || clock - checkedAt > 0.5) {
        stale = false;
        checkedAt = clock;
        const wanted = options.palette;
        const own = isPair(wanted) ? wanted[isDarkSurface(readColor(getComputedStyle(layer).color)) ? "dark" : "light"] : wanted;
        palette.aim(layer, resolvePalette(layer, own));
      }

      const move = still || paused ? 0 : delta * speed;
      frame.delta = move;
      frame.time = still ? 1.2 : frame.time + move;
      frame.size = options.size ?? 1;
      frame.state = options.state ?? "";
      frame.figure = options.figure;

      // Colour arrives, holds for a moment, then the light goes.
      const leaving = options.isActive === false || (done && !still && statusTime > 1.25);
      let moving = palette.ease(still ? 1 : delta);
      const blend = (state: [number, number], target: number, stiffness: number) => {
        if (still) {
          state[0] = target;
          state[1] = 0;
        } else spring(state, target, delta, stiffness);
        if (!rests(state, target)) moving = true;
        return clamp01(state[0]);
      };
      frame.active = blend(active, leaving ? 0 : 1, done ? 14 : 26);
      frame.tone = blend(tone, done ? 1 : 0, 40);
      frame.thinking = blend(thinking, status === "thinking" ? 1 : 0, 26);
      for (const motion of MOTIONS) frame.motion[motion] = blend(weights[motion], motion === (options.motion ?? "none") ? 1 : 0, 22);
      frame.turn += move * (0.02 + 0.18 * frame.active * (1 - frame.tone));
      if (move || still || !frame.level) follow(move || delta, still);
      if (program.step?.(frame, delta, still)) moving = true;

      build();
      frame.table = palette.table;
      frame.dark = palette.dark;
      if (leaving && !moving) {
        clear();
        return false;
      }
      paint();
      paintRim();
      if (done && !still && !leaving) return true;
      return moving || (!still && !paused);
    },
    dispose() {
      under.canvas.remove();
      sharp.canvas.remove();
      line?.canvas.remove();
      delete layer.dataset.look;
    },
  };
}
