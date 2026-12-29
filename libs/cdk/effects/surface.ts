// The canvas under the veil and the spotlight. Both are smooth fields, so the field itself is computed on a coarse grid of
// nodes and only looked up in between: a dot look with 120 000 dots costs little more than a soft one. Internal: not exported
// from the entry point.
import { BAYER, type EffectLookFunction, fadeSnapshot, layerCanvas, styleCells } from "./cells.ts";

/** Above this many cells the dots grow. */
const MAX_CELLS = 240_000;
/** Cells between two nodes of a dot look. */
const STEP = 4;

/** Opacity (0–1) of a cell with this strength; `threshold` is the ordered-dither value of its place, 0–1. */
export type Ink = (strength: number, threshold: number) => number;

export interface FieldSurface {
  readonly canvas: HTMLCanvasElement;
  /** Nodes across and down; node `i` sits at `i * du` of the width, node `j` at `j * dv` of the height. */
  readonly across: number;
  readonly down: number;
  readonly du: number;
  readonly dv: number;
  /** Written by the effect before `paint`, row by row: strength 0–1, and position in the palette in turns. */
  readonly strength: Float32Array;
  readonly hue: Float32Array;
  /** Sizes the grid for a look; `true` when it was rebuilt. The soft look draws `softCell` px cells and blurs them away. A new
   *  look or `key` cross-fades from the last picture. */
  fit(width: number, height: number, look: string, softCell: number, key?: string): boolean;
  /** Recomputes the opacities; call it when what `ink` depends on changed. */
  ink(of: Ink): void;
  paint(table: Float32Array, own: EffectLookFunction | undefined, amount: number, time: number): void;
  clear(): void;
  remove(): void;
}

export function fieldSurface(layer: HTMLElement): FieldSurface | undefined {
  const context = layerCanvas(layer);
  if (!context) return undefined;
  const { canvas } = context;
  let built = "";
  let shown = "";
  let step = 1;
  let columns = 0;
  let rows = 0;
  let across = 0;
  let down = 0;
  let strength = new Float32Array(0);
  let hue = new Float32Array(0);
  let rowStrength = new Float32Array(0);
  let rowHue = new Float32Array(0);
  let image: ImageData | undefined;
  let pixels = new Uint32Array(0);
  const colors = new Uint32Array(256);
  // Alpha byte for 16 dither places × 256 strengths.
  const inks = new Uint32Array(4096);

  return {
    canvas,
    get across() {
      return across;
    },
    get down() {
      return down;
    },
    get du() {
      return step / columns;
    },
    get dv() {
      return step / rows;
    },
    get strength() {
      return strength;
    },
    get hue() {
      return hue;
    },
    fit(width, height, look, softCell, key = "") {
      const next = `${width}x${height} ${look} ${key}`;
      if (next === built) return false;
      if (shown && shown !== look + key) fadeSnapshot(canvas);
      built = next;
      shown = look + key;
      layer.dataset.look = look;
      let cell = look === "glow" ? softCell : look === "pixel" ? 3 : 2;
      const cells = (width * height) / (cell * cell);
      if (cells > MAX_CELLS) cell = Math.ceil(cell * Math.sqrt(cells / MAX_CELLS) * 2) / 2;
      step = look === "glow" ? 1 : STEP;
      columns = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);
      across = Math.ceil(columns / step) + 1;
      down = Math.ceil(rows / step) + 1;
      strength = new Float32Array(across * down);
      hue = new Float32Array(across * down);
      rowStrength = new Float32Array(across);
      rowHue = new Float32Array(across);
      layer.style.setProperty("--effect-cell", `${cell}px`);
      canvas.width = columns;
      canvas.height = rows;
      canvas.style.width = `${columns * cell}px`;
      canvas.style.height = `${rows * cell}px`;
      styleCells(canvas, look, cell);
      if (look === "glow") {
        canvas.style.filter = "blur(6px)";
        // Reaches over the edge: the blur would thin out there.
        canvas.style.scale = `${1 + 24 / width} ${1 + 24 / height}`;
      } else canvas.style.scale = "";
      image = context.createImageData(columns, rows);
      pixels = new Uint32Array(image.data.buffer);
      return true;
    },
    ink(of) {
      for (let place = 0; place < 16; place++) {
        for (let s = 0; s < 256; s++) {
          const alpha = of(s / 255, BAYER[place]!);
          inks[place * 256 + s] = (alpha <= 0 ? 0 : alpha >= 1 ? 255 : Math.round(alpha * 255)) << 24;
        }
      }
    },
    paint(table, own, amount, time) {
      if (!image) return;
      // Packed as the bytes R, G, B, A of a little-endian word (every browser platform).
      for (let i = 0; i < 256; i++) colors[i] = (table[i * 3]! & 255) | ((table[i * 3 + 1]! & 255) << 8) | ((table[i * 3 + 2]! & 255) << 16);
      const share = 1 / step;
      for (let y = 0; y < rows; y++) {
        const row = (y / step) | 0;
        const q = (y - row * step) * share;
        const above = row * across;
        const below = above + across;
        for (let i = 0; i < across; i++) {
          rowStrength[i] = (strength[above + i]! + (strength[below + i]! - strength[above + i]!) * q) * 255;
          rowHue[i] = (hue[above + i]! + (hue[below + i]! - hue[above + i]!) * q) * 256;
        }
        const places = (y & 3) * 4;
        let at = y * columns;
        for (let i = 0, x = 0; x < columns; i++) {
          let s = rowStrength[i]!;
          let h = rowHue[i]!;
          const ds = (rowStrength[i + 1]! - s) * share;
          const dh = (rowHue[i + 1]! - h) * share;
          const end = Math.min(columns, x + step);
          if (s < 0.5 && s + ds * step < 0.5) {
            pixels.fill(0, at, at + end - x);
            at += end - x;
            x = end;
            continue;
          }
          for (; x < end; x++, s += ds, h += dh) {
            const alpha = own ? (Math.min(1, Math.max(0, own(s / 255, x, y, time))) * amount * 255) << 24 : inks[((places + (x & 3)) << 8) | s]!;
            pixels[at++] = alpha ? colors[h & 255]! | alpha : 0;
          }
        }
      }
      context.putImageData(image, 0, 0);
    },
    clear() {
      context.clearRect(0, 0, columns || 1, rows || 1);
    },
    remove() {
      canvas.remove();
      delete layer.dataset.look;
    },
  };
}
