// The spotlight: a coloured trail that follows the pointer over a box and cools behind it. Nothing is drawn, and no canvas
// exists, before the pointer enters; the loop sleeps again once the trail is cold or the pointer rests.
import { type EffectLook, lookName } from "./cells.ts";
import { followHeat } from "./heat.ts";
import { clamp01, type Drawing, drawingOf, prefersStill, startDrawing, stopDrawing, wakeDrawing } from "./loop.ts";
import { type EffectPalette, livePalette, resolveColors } from "./palette.ts";
import { type FieldSurface, fieldSurface } from "./surface.ts";

export interface SpotlightOptions {
  /** @default "glow" */
  look?: EffectLook;
  /** @default "spectrum" */
  palette?: EffectPalette;
  /** Width of the trail, as a factor. @default 1 */
  size?: number;
  /** Strength of the colour, 0–1. @default 0.6 */
  intensity?: number;
}

interface SpotlightDrawing extends Drawing {
  spotlight: true;
  update(options: SpotlightOptions): void;
}

/** Lights the pointer's way over the parent of `layer`, or updates the light that is there. `stopEffect(layer)` removes it.
 *  With reduced motion there is no trail. */
export function drawSpotlight(layer: HTMLElement, options: SpotlightOptions = {}): void {
  const current = drawingOf(layer) as SpotlightDrawing | undefined;
  if (current?.spotlight) return current.update(options);
  stopDrawing(layer);
  const host = layer.parentElement;
  if (host) startDrawing(layer, createSpotlight(layer, host, options));
}

function createSpotlight(layer: HTMLElement, host: HTMLElement, first: SpotlightOptions): SpotlightDrawing {
  let options = first;
  let surface: FieldSurface | undefined;
  let width = 0;
  let height = 0;
  let inked = "";
  let time = 0;
  /** Speed of the drift: 1 while the pointer moves, 0 a moment after it rests. */
  let drift = 0;
  let entered = false;
  let stale = true;
  let columnBend = new Float32Array(0);
  const palette = livePalette();
  const follow = () =>
    followHeat(host, {
      columns: 56,
      rows: 24,
      spread: 0.05 * (options.size ?? 1) ** 2,
      cooling: 1.7,
      onWarm() {
        if (prefersStill()) return;
        // Every visit starts with the theme as it is now.
        if (!entered) stale = true;
        entered = true;
        drift = 1;
        wakeDrawing(layer);
      },
    });
  let heat = follow();

  return {
    spotlight: true,
    interval: 1000 / 60,
    update(next) {
      const resized = (next.size ?? 1) !== (options.size ?? 1);
      options = next;
      stale = true;
      if (resized) {
        heat.dispose();
        heat = follow();
      }
      if (entered) wakeDrawing(layer);
    },
    resize(w, h) {
      width = w;
      height = h;
    },
    draw(delta) {
      if (!entered) return false;
      if (prefersStill() || !heat.step(delta)) {
        entered = false;
        surface?.clear();
        return false;
      }
      surface ??= fieldSurface(layer);
      if (!surface) return false;
      if (stale) {
        const colors = options.palette ?? "spectrum";
        palette.aim(layer, typeof colors === "string" ? colors : resolveColors(layer, colors));
      }
      stale = false;
      const easing = palette.ease(delta);
      drift *= Math.exp(-delta * 2);
      time += delta * drift;

      const look = lookName(options.look ?? "glow");
      this.interval = look === "glow" ? 1000 / 60 : 1000 / 30;
      surface.fit(width, height, look, 4);
      // Soft light on a white surface reads as paint, so it stays a tint there: at the default intensity, muted text over the
      // warmest place keeps 4.5:1.
      const amount = clamp01(options.intensity ?? 0.6) * (look === "glow" ? (palette.dark ? 0.42 : 0.22) : 1);
      const mix = `${look} ${amount}`;
      if (mix !== inked) {
        inked = mix;
        surface.ink(
          look === "dither"
            ? (v, place) => (v * 0.75 > place ? amount : 0)
            : look === "pixel"
              ? (v, place) => (Math.floor(v * 4 + place) / 4) * 0.8 * amount
              : (v) => v * amount,
        );
      }

      const { across, down, du, dv, strength, hue } = surface;
      if (columnBend.length !== across) columnBend = new Float32Array(across);
      for (let x = 0; x < across; x++) columnBend[x] = 0.05 * Math.sin(x * du * 15 - time * 1.1);
      for (let y = 0, i = 0; y < down; y++) {
        const v = y * dv;
        const bend = 0.02 * Math.sin(v * 9 + time * 1.3);
        for (let x = 0; x < across; x++, i++) {
          const u = x * du;
          const warmth = heat.at(u + bend, v + columnBend[x]!);
          strength[i] = warmth < 0.01 ? 0 : warmth;
          hue[i] = u * 0.8 + v * 0.25 + warmth * 0.22 + time * 0.04 + 1;
        }
      }
      surface.paint(palette.table, typeof options.look === "function" ? options.look : undefined, amount, time);
      return easing || !heat.settled || drift > 0.02;
    },
    dispose() {
      heat.dispose();
      surface?.remove();
    },
  };
}
