// A flowing colour field that stands in for content which is still being made. It gets brighter with the progress, bends under
// the pointer, and dissolves into the finished content cell by cell. Going back lets the cells return.
//
// DOM contract (the caller renders it, final on the server): the layer is an empty element that fills its parent, above the
// finished content. The parent's background is the paper the colours are mixed with, so it has to be opaque. Written on the
// parent: `data-revealed` while any part of the content shows, `--generating-reveal` (0–1) for looks whose cells have gaps.
import { BAYER, type EffectLook, fadeSnapshot, layerCanvas, lookName } from "./cells.ts";
import { followHeat, type Heat } from "./heat.ts";
import { clamp01, type Drawing, drawingOf, fraction, prefersStill, startDrawing, stopDrawing, wakeDrawing } from "./loop.ts";
import { type EffectPalette, livePalette, readColor, resolvePalette, type Rgb } from "./palette.ts";

export interface GeneratingOptions {
  /** 0–100; `undefined` while it is not known. */
  progress?: number;
  /** The content is ready: the field dissolves into it. @default false */
  isDone?: boolean;
  /** The work failed: the field fades and comes to rest. @default false */
  isError?: boolean;
  /** @default "dither" */
  look?: EffectLook;
  /** @default "spectrum" */
  palette?: EffectPalette;
}

/** Seconds to dissolve, and to come back. */
const DISSOLVE = 1.3;
const RETURN = 0.9;
const APPEAR = 400;
const FADE = 200;
/** Moment of the flow a visitor who asked for less motion sees. */
const STILL_TIME = 9;
const CELL: Record<string, number> = { dither: 2, pixel: 3, glow: 4, custom: 3 };
const MAX_CELLS = 60_000;
const HEAT = { columns: 48, rows: 30, spread: 0.012 };

interface GeneratingDrawing extends Drawing {
  update(options: GeneratingOptions): void;
}

/** Starts the field in `layer`, or updates it. Started with `isDone`, it shows the content at once and draws nothing. */
export function drawGenerating(layer: HTMLElement, options: GeneratingOptions = {}): void {
  const current = drawingOf(layer) as GeneratingDrawing | undefined;
  if (current) return current.update(options);
  const drawing = createField(layer, options);
  if (drawing) startDrawing(layer, drawing);
}

/** Removes the field and its listeners. */
export function stopGenerating(layer: HTMLElement): void {
  stopDrawing(layer);
}

function createField(layer: HTMLElement, first: GeneratingOptions): GeneratingDrawing | undefined {
  const parent = layer.parentElement;
  const context = parent && layerCanvas(layer);
  if (!parent || !context) return undefined;
  const { canvas } = context;
  const palette = livePalette();
  let options = first;
  let paper: Rgb = [0, 0, 0];
  let heat: Heat | undefined;
  let width = 0;
  let height = 0;
  let builtFor = "";
  let look = "";
  let columns = 0;
  let rows = 0;
  let image: ImageData | undefined;
  let time = 0;
  let clock = 0;
  let checkedAt = -1;
  let shown = 0;
  /** 1 while working, less after an error. */
  let energy = 1;
  /** 0 = only the field, 1 = only the content. */
  let done = first.isDone ? 1 : 0;
  let hasAppeared = false;

  const reveal = (value: number) => {
    parent.toggleAttribute("data-revealed", value > 0);
    if (value > 0 && value < 1) parent.style.setProperty("--generating-reveal", clamp01(value * 1.6).toFixed(3));
    else parent.style.removeProperty("--generating-reveal");
  };

  function build(): void {
    const next = lookName(options.look ?? "dither");
    const key = `${width}x${height} ${next}`;
    if (key === builtFor || !width || !height) return;
    if (look && look !== next) fadeSnapshot(canvas);
    builtFor = key;
    look = next;
    layer.dataset.look = next;
    let cell = CELL[next]!;
    const cells = (width * height) / (cell * cell);
    if (cells > MAX_CELLS) cell = Math.ceil(cell * Math.sqrt(cells / MAX_CELLS) * 2) / 2;
    columns = canvas.width = Math.ceil(width / cell);
    rows = canvas.height = Math.ceil(height / cell);
    canvas.style.width = `${columns * cell}px`;
    canvas.style.height = `${rows * cell}px`;
    layer.style.setProperty("--effect-cell", `${cell}px`);
    image = context!.createImageData(columns, rows);
  }

  function paint(warm: boolean): void {
    if (!image) return;
    const data = image.data;
    const { table } = palette;
    const custom = typeof options.look === "function" ? options.look : undefined;
    const soft = look === "glow";
    const gain = (0.5 + 0.55 * shown) * energy;
    const t = time;
    const bend = (u: number, v: number) => heat!.at(u, v);
    for (let row = 0; row < rows; row++) {
      const v0 = row / rows;
      const slow = t * 0.9 + 2.2 * Math.sin(v0 * 3.4 - t * 0.5);
      for (let column = 0; column < columns; column++) {
        const p = (row * columns + column) * 4;
        const threshold = BAYER[(row & 3) * 4 + (column & 3)]!;
        let u = column / columns;
        let v = v0;
        let warmth = 0;
        let drift = slow;
        if (warm) {
          warmth = bend(u + 0.025 * Math.sin(v * 17 + t * 1.3), v + 0.035 * Math.sin(u * 15 - t * 1.1));
          if (warmth > 0.004) {
            const du = (bend(u + 0.04, v) - bend(u - 0.04, v)) * 0.3;
            const dv = (bend(u, v + 0.06) - bend(u, v - 0.06)) * 0.3;
            u += du;
            v += dv;
            drift = t * 0.9 + 2.2 * Math.sin(v * 3.4 - t * 0.5);
          }
        }
        let n = 0.5 + 0.25 * Math.sin(u * 5 + drift) + 0.25 * Math.sin(v * 6 - t * 0.7 + 1.8 * Math.sin(u * 4 + t * 0.6));
        n = clamp01(n ** 2.1 * gain + warmth * 0.62);
        let show = 1;
        if (done > 0) {
          // The bright middle goes first.
          const z = (0.55 * n + 0.45 * (1 - Math.hypot(u - 0.5, v - 0.5)) + done * 1.9 - 1.25) * 2.2;
          show = soft ? 1 - clamp01(z) : z > threshold * 0.8 ? 0 : 1;
        }
        if (!show) {
          data[p + 3] = 0;
          continue;
        }
        let a: number;
        if (custom) a = clamp01(custom(n, column, row, t));
        else if (soft) a = n * 0.85;
        else if (look === "pixel") a = Math.min(1, Math.ceil(n ** 0.7 * 5) / 5) ** 2;
        else a = n > threshold * 0.95 ? 0.6 + 0.4 * n : 0;
        const c = ((fraction(u * 0.55 + v * 0.35 + n * 0.25 + t * 0.03 + warmth * 0.1) * 255) | 0) * 3;
        for (let j = 0; j < 3; j++) data[p + j] = paper[j]! + (table[c + j]! - paper[j]!) * a;
        data[p + 3] = show * 255;
      }
    }
    context!.putImageData(image, 0, 0);
  }

  function rest(): void {
    context!.clearRect(0, 0, columns || 1, rows || 1);
    heat?.dispose();
    heat = undefined;
    hasAppeared = false;
  }

  reveal(done);
  const drawing: GeneratingDrawing = {
    interval: 1000 / 30,
    update(next) {
      options = next;
      checkedAt = -1;
      wakeDrawing(layer);
    },
    recheck() {
      checkedAt = -1;
    },
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
    },
    draw(delta) {
      const still = prefersStill();
      const target = options.isDone ? 1 : 0;
      if (done === 1 && target === 1) {
        if (hasAppeared) rest();
        reveal(1);
        return false;
      }
      clock += delta;
      // The theme can change without telling us: look twice a second.
      if (checkedAt < 0 || clock - checkedAt > 0.5) {
        checkedAt = clock;
        palette.aim(layer, resolvePalette(layer, options.palette));
        paper = readColor(getComputedStyle(parent).backgroundColor);
      }
      build();
      // Soft light needs every display frame, dots do not.
      drawing.interval = look === "glow" ? 1000 / 60 : 1000 / 30;
      const goal = options.progress === undefined ? 0.5 : clamp01(options.progress / 100);
      if (still) {
        while (palette.ease(1)); // no blend: the new colours at once
        time = STILL_TIME;
        shown = goal;
        energy = options.isError ? 0.45 : 1;
        const was = done;
        done = target;
        reveal(target);
        if (!target) {
          paint(false);
          hasAppeared = true;
        } else if (was < 1 && typeof canvas.animate === "function") {
          canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE }).finished.then(
            () => done === 1 && rest(),
            () => {},
          );
        } else rest();
        return false;
      }
      heat ??= followHeat(parent, { ...HEAT, onWarm: () => wakeDrawing(layer) });
      const easing = palette.ease(delta);
      shown += (goal - shown) * (1 - Math.exp(-delta * 3));
      const calm = options.isError ? 0.45 : 1;
      energy += (calm - energy) * (1 - Math.exp(-delta * 4));
      // After an error the flow slows down with the light and stops.
      time += delta * clamp01((energy - 0.45) / 0.55);
      done = target > done ? Math.min(1, done + delta / DISSOLVE) : target < done ? Math.max(0, done - delta / RETURN) : done;
      const warm = heat.step(delta);
      reveal(done);
      paint(warm);
      if (!hasAppeared) {
        hasAppeared = true;
        if (done === 0 && typeof canvas.animate === "function") canvas.animate([{ opacity: 0 }, {}], { duration: APPEAR, easing: "ease-out" });
      }
      if (done === 1) {
        rest();
        return false;
      }
      return !options.isError || Math.abs(energy - calm) > 0.004 || warm || easing || done !== target;
    },
    dispose() {
      heat?.dispose();
      canvas.remove();
      parent.removeAttribute("data-revealed");
      parent.style.removeProperty("--generating-reveal");
      delete layer.dataset.look;
      layer.style.removeProperty("--effect-cell");
    },
  };
  return drawing;
}
