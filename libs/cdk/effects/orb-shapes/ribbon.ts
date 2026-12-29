// A ribbon is a line with six strands of light along it: the outline of the orb, an eye, a mouth. Both looks are drawn from the
// same ribbons: the soft one as paths, the dotted ones by asking every cell for its nearest point of the line.
import type { EffectFrame } from "../cells.ts";

export interface RibbonStrand {
  /** Away from the line along its normal, and half the width, at every point. Everything is in shares of the orb's size. */
  offset: Float32Array;
  width: Float32Array;
  /** How much of the width lies on the inner side. */
  inner: number;
  strength: number;
}
export interface Ribbon {
  isClosed: boolean;
  count: number;
  /** x and y in turn, from the middle of the orb. */
  points: Float32Array;
  normals: Float32Array;
  strands: RibbonStrand[];
  /** How far the light of the dotted looks spreads. */
  halo: number;
}

/** Unit normals of a line, on the left of its direction: outside of a loop that runs clockwise on a screen. */
export function normalsOf(points: Float32Array, isClosed: boolean, reach = 1): Float32Array {
  const count = points.length / 2;
  const normals = new Float32Array(points.length);
  for (let i = 0; i < count; i++) {
    const before = isClosed ? (i + count - reach) % count : Math.max(0, i - reach);
    const after = isClosed ? (i + reach) % count : Math.min(count - 1, i + reach);
    const x = points[after * 2]! - points[before * 2]!;
    const y = points[after * 2 + 1]! - points[before * 2 + 1]!;
    const length = Math.hypot(x, y) || 1;
    normals[i * 2] = y / length;
    normals[i * 2 + 1] = -x / length;
  }
  return normals;
}

export function fillRibbons(ribbons: readonly Ribbon[], canvas: CanvasRenderingContext2D, strength: number): void {
  const size = canvas.canvas.width;
  for (const { isClosed, count, points, normals, strands } of ribbons) {
    for (const { offset, width, inner, strength: own } of strands) {
      if (own < 0.01) continue;
      const path = new Path2D();
      const side = (share: number, isBack: boolean, isStart: boolean): void => {
        const last = isClosed ? count : count - 1;
        for (let j = 0; j <= last; j++) {
          const i = (isBack ? last - j : j) % count;
          const away = offset[i]! + width[i]! * share;
          const x = size * (0.5 + points[i * 2]! + normals[i * 2]! * away);
          const y = size * (0.5 + points[i * 2 + 1]! + normals[i * 2 + 1]! * away);
          if (j || !isStart) path.lineTo(x, y);
          else path.moveTo(x, y);
        }
      };
      side(1, false, true);
      if (isClosed) path.closePath();
      side(-inner, true, isClosed);
      path.closePath();
      canvas.globalAlpha = strength * own;
      canvas.fill(path, "evenodd");
    }
  }
  canvas.globalAlpha = 1;
}

/** Light further away from its strand than this is not visible. */
const HALO = 0.11;

/** Adds up the light of all ribbons per cell. The arrays live as long as the orb keeps its size. */
export function createCellLight(): (ribbons: readonly Ribbon[], frame: EffectFrame) => Float32Array {
  let light = new Float32Array(0);
  let nearest = new Float32Array(0);
  let places = new Uint16Array(0);
  let touched = new Uint32Array(0);
  return (ribbons, frame) => {
    const { columns, rows, cell, width, height } = frame;
    const total = columns * rows;
    if (light.length !== total) {
      light = new Float32Array(total);
      nearest = new Float32Array(total);
      places = new Uint16Array(total);
      touched = new Uint32Array(total);
    } else light.fill(0);
    const unit = cell / width;
    const middleX = width / 2 / cell - 0.5;
    const middleY = height / 2 / cell - 0.5;
    for (const { count, points, normals, strands, halo: spread } of ribbons) {
      const halo = -1 / (spread * frame.size);
      const shown = strands.filter((strand) => strand.strength > 0.01);
      if (!shown.length) continue;
      let furthest = 0;
      for (const { offset } of shown) for (let i = 0; i < count; i++) furthest = Math.max(furthest, Math.abs(offset[i]!));
      const reach = (HALO + furthest) / unit;
      const reachSquare = reach * reach;
      let found = 0;
      nearest.fill(Infinity);
      for (let i = 0; i < count; i++) {
        const x = middleX + points[i * 2]! / unit;
        const y = middleY + points[i * 2 + 1]! / unit;
        const lastRow = Math.min(rows - 1, Math.floor(y + reach));
        for (let row = Math.max(0, Math.ceil(y - reach)); row <= lastRow; row++) {
          const down = (row - y) * (row - y);
          const half = Math.sqrt(reachSquare - down);
          const last = Math.min(columns - 1, Math.floor(x + half));
          for (let column = Math.max(0, Math.ceil(x - half)); column <= last; column++) {
            const at = row * columns + column;
            const far = (column - x) * (column - x) + down;
            const known = nearest[at]!;
            if (far >= known) continue;
            if (known === Infinity) touched[found++] = at;
            nearest[at] = far;
            places[at] = i;
          }
        }
      }
      for (let n = 0; n < found; n++) {
        const at = touched[n]!;
        const i = places[at]!;
        const column = at % columns;
        const x = (column - middleX) * unit - points[i * 2]!;
        const y = ((at - column) / columns - middleY) * unit - points[i * 2 + 1]!;
        const across = x * normals[i * 2]! + y * normals[i * 2 + 1]!;
        const straight = Math.sqrt(nearest[at]!) * unit;
        // Beside a point the line is nearer than the point itself. Around a corner or an end it is the point that counts.
        const isBeside = straight * straight - across * across < 0.0001;
        const away = isBeside ? across : across < 0 ? -straight : straight;
        let sum = 0;
        for (const { offset, width: widths, strength } of shown) {
          const q = Math.abs(away - offset[i]!);
          sum += strength * (0.42 * Math.exp(-q / (widths[i]! + 0.004)) + 0.05 * Math.exp(q * halo));
        }
        light[at]! += sum;
      }
    }
    return light;
  };
}
