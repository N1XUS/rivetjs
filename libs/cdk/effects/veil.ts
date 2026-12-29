// The veil: a slow field of colour for heroes and cards. Two crossed waves decide where it is dense, a palette runs through
// it, and one side stays clear for text. Warmth under the pointer bends the field and lights it a little.
import { type EffectLook, lookName } from "./cells.ts";
import { followHeat, type Heat } from "./heat.ts";
import { clamp01, type Drawing, drawingOf, prefersStill, rests, smooth, spring, startDrawing, stopDrawing, wakeDrawing } from "./loop.ts";
import { livePalette, resolveColors } from "./palette.ts";
import { fieldSurface } from "./surface.ts";

/** The side that stays clear for text. */
export type VeilFade = "start" | "end" | "top" | "bottom" | "none";

export interface VeilOptions {
  /** CSS colours in order; the last one runs back into the first. @default VEIL_COLORS */
  colors?: readonly string[];
  /** @default "glow" */
  look?: EffectLook;
  /** @default 1 */
  speed?: number;
  /** Strength of the colour, 0–1. @default 1 */
  intensity?: number;
  /** `"start"` and `"end"` follow the text direction and turn into `"top"` on a layer narrower than 640 px. @default "start" */
  fade?: VeilFade;
  /** The pointer over the layer's parent bends the field. @default true */
  isInteractive?: boolean;
  /** Holds the field where it is; changes still blend. @default false */
  isPaused?: boolean;
  /** Fades in and out. @default true */
  isActive?: boolean;
}

/** Evening light, warm to blue. Effect light, not theme tokens: neighbours are close in hue, so no mix turns grey, and every
 *  stop has a middle lightness, so the same set works on light and dark surfaces. */
export const VEIL_COLORS: readonly string[] = ["#ff8a3d", "#ff4d8d", "#8a5cff", "#3b82f6"];

const NARROW = 640;

interface VeilDrawing extends Drawing {
  veil: true;
  update(options: VeilOptions): void;
}

/** Draws a veil in `layer`, or updates the one that is there. `stopEffect(layer)` removes it. */
export function drawVeil(layer: HTMLElement, options: VeilOptions = {}): void {
  const current = drawingOf(layer) as VeilDrawing | undefined;
  if (current?.veil) return current.update(options);
  stopDrawing(layer);
  const drawing = createVeil(layer, options);
  if (drawing) startDrawing(layer, drawing);
}

function createVeil(layer: HTMLElement, first: VeilOptions): VeilDrawing | undefined {
  const surface = fieldSurface(layer);
  if (!surface) return undefined;
  const palette = livePalette();
  const active: [number, number] = [0, 0];
  const strong: [number, number] = [0, 0];
  let options = first;
  let heat: Heat | undefined;
  let width = 0;
  let height = 0;
  let time = 4;
  let clock = 0;
  let checkedAt = 0;
  let stale = true;
  let rtl = false;
  let inked = "";
  // Per column and per row of nodes, so the field costs one sine per node.
  let columnWave = new Float32Array(0);
  let columnBend = new Float32Array(0);

  const wake = () => {
    if (options.isPaused !== true && options.isActive !== false && !prefersStill()) wakeDrawing(layer);
  };
  function listen(): void {
    const host = layer.parentElement;
    const wanted = options.isInteractive !== false && host;
    if (!wanted) {
      heat?.dispose();
      heat = undefined;
    } else heat ??= followHeat(host, { columns: 60, rows: 20, onWarm: wake });
  }

  /** How much of the field shows at `u`, `v`: 0 on the clear side, 1 on the other. */
  function shown(u: number, v: number): number {
    let side = options.fade ?? "start";
    if (width < NARROW && (side === "start" || side === "end")) side = "top";
    if (side === "none") return 1;
    if (side === "top" || side === "bottom") return smooth(((side === "top" ? v : 1 - v) - 0.3) / 0.6);
    return smooth((((side === "start") !== rtl ? u : 1 - u) - 0.3) / 0.5);
  }

  function field(hot: Heat | undefined): void {
    const { across, down, du, dv, strength, hue } = surface!;
    const tall = width < NARROW;
    const ratio = width / height;
    const grain = Math.min(1.6, ratio * 0.6) * 4;
    const stretch = tall ? 5 : 7.5;
    if (columnWave.length !== across) {
      columnWave = new Float32Array(across);
      columnBend = new Float32Array(across);
    }
    for (let x = 0; x < across; x++) {
      columnWave[x] = 2.2 * Math.sin(x * du * grain + time * 0.45);
      columnBend[x] = 0.03 * Math.sin(x * du * 15 - time * 1.1);
    }
    for (let y = 0, i = 0; y < down; y++) {
      const v = y * dv;
      const rowBend = 0.02 * Math.sin(v * 9 + time * 1.3);
      const rowWave = 2.2 * Math.sin(v * 3.4 - time * 0.4) + time * 0.7;
      for (let x = 0; x < across; x++, i++) {
        let u = x * du;
        let w = v;
        let warmth = 0;
        const open = shown(u, v);
        if (hot) {
          const sampleU = u + rowBend;
          const sampleV = w + columnBend[x]!;
          warmth = hot.at(sampleU, sampleV);
          if (warmth > 0.004) {
            // The slope of the warmth pushes the field aside, like air over a hot road.
            u += (hot.at(sampleU + 0.03, w) - hot.at(sampleU - 0.03, w)) * 0.22;
            w += (hot.at(u, w + 0.06) - hot.at(u, w - 0.06)) * 0.3;
          }
        }
        let n = 0;
        if (open > 0.004 || warmth > 0.004) {
          n = 0.5 + 0.25 * Math.sin(u * stretch + rowWave) + 0.25 * Math.sin(w * 5 - time * 0.55 + columnWave[x]!);
          n = Math.min(1, n * n * 1.05 * open + warmth * 0.5 * (0.35 + 0.65 * open));
        }
        strength[i] = n;
        hue[i] = u * 0.7 + w * 0.45 + n * 0.28 + time * 0.025 + warmth * 0.08 + 1;
      }
    }
  }

  return {
    veil: true,
    interval: 1000 / 60,
    update(next) {
      options = next;
      stale = true;
      listen();
      wakeDrawing(layer);
    },
    recheck() {
      stale = true;
    },
    resize(w, h) {
      width = w;
      height = h;
      listen();
    },
    draw(delta) {
      const still = prefersStill();
      const paused = options.isPaused === true;
      const leaving = options.isActive === false;
      const look = lookName(options.look ?? "glow");
      this.interval = look === "glow" ? 1000 / 60 : 1000 / 30;
      clock += delta;
      if (stale || clock - checkedAt > 0.5) {
        stale = false;
        checkedAt = clock;
        palette.aim(layer, resolveColors(layer, options.colors?.length ? options.colors : VEIL_COLORS));
        rtl = getComputedStyle(layer).direction === "rtl";
      }
      let moving = palette.ease(still ? 1 : delta);
      const blend = (state: [number, number], target: number) => {
        if (still) {
          state[0] = target;
          state[1] = 0;
        } else spring(state, target, delta, 26);
        if (!rests(state, target)) moving = true;
        return clamp01(state[0]);
      };
      const presence = blend(active, leaving ? 0 : 1);
      // Soft light on a white surface reads as paint, so it stays a tint there. Dots show the surface between them.
      const ceiling = palette.dark ? 0.8 : look === "glow" ? 0.5 : 0.8;
      const target = clamp01(options.intensity ?? 1) * ceiling;
      // The first picture fades in through `presence` alone.
      if (!inked) strong[0] = target;
      const amount = blend(strong, target) * presence;
      if (leaving && !moving) {
        surface.clear();
        return false;
      }
      if (still) time = 6;
      else if (!paused) time += delta * (options.speed ?? 1);
      const hot = !still && !paused && heat?.step(delta) ? heat : undefined;

      surface.fit(width, height, look, 6, options.fade ?? "start");
      const mix = `${look} ${amount.toFixed(3)}`;
      if (mix !== inked) {
        inked = mix;
        surface.ink(
          look === "dither"
            ? (n, place) => (n > place * 0.95 ? (0.65 + 0.35 * n) * amount : 0)
            : look === "pixel"
              ? (n) => (Math.ceil(n ** 0.8 * 5 - 0.3) / 5) * amount
              : (n) => n * amount,
        );
      }
      field(hot);
      surface.paint(palette.table, typeof options.look === "function" ? options.look : undefined, amount, time);
      return moving || (!still && !paused);
    },
    dispose() {
      heat?.dispose();
      surface.remove();
    },
  };
}
