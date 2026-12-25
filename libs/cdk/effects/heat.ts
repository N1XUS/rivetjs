// A small grid of warmth that follows the pointer, spreads and cools. The veil, the spotlight and the generating frame bend or
// light their field with it.

export interface Heat {
  /** Moves the warm spot, spreads and cools the grid. `false` once it is cold and the pointer is away. */
  step(delta: number): boolean;
  /** `true` while a resting pointer adds as much warmth as the grid loses: nothing moves until the pointer does. */
  readonly settled: boolean;
  /** Warmth at `u`, `v` (0–1 across and down). */
  at(u: number, v: number): number;
  dispose(): void;
}

export interface HeatOptions {
  columns: number;
  rows: number;
  /** Size of the warm spot (larger = wider). @default 0.03 */
  spread?: number;
  /** How fast it cools, per second. @default 1.5 */
  cooling?: number;
  /** Called on every pointer move over the host: wake the drawing here. */
  onWarm?: () => void;
}

/** Follows the pointer over `host`: a mouse or pen that hovers, a finger while it is down. */
export function followHeat(host: HTMLElement, options: HeatOptions): Heat {
  const { columns, rows, spread = 0.03, cooling = 1.5, onWarm } = options;
  let grid = new Float32Array(columns * rows);
  let next = new Float32Array(columns * rows);
  let x = 0;
  let y = 0;
  let toX = 0;
  let toY = 0;
  let over = 0;
  let presence = 0;
  let warm = false;
  let settled = false;

  const move = (event: PointerEvent) => {
    const box = host.getBoundingClientRect();
    if (!box.width || !box.height) return;
    toX = (event.clientX - box.left) / box.width;
    toY = (event.clientY - box.top) / box.height;
    if (!over) {
      x = toX;
      y = toY;
    }
    over = 1;
    settled = false;
    onWarm?.();
  };
  const leave = () => {
    if (!over) return;
    over = 0;
    settled = false;
    // It may sleep over a resting pointer: it still has to cool.
    onWarm?.();
  };
  host.addEventListener("pointerdown", move, { passive: true });
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  host.addEventListener("pointercancel", leave, { passive: true });

  return {
    get settled() {
      return settled;
    },
    step(delta) {
      const fromX = x;
      const fromY = y;
      const k = 1 - Math.exp(-delta * 12);
      x += (toX - x) * k;
      y += (toY - y) * k;
      presence += (over - presence) * (1 - Math.exp(-delta * 8));
      const add = presence * Math.min(0.5, delta * 2.2 + Math.hypot(x - fromX, y - fromY) * 5);
      if (add <= 0.001 && !warm) return over > 0;
      const keep = Math.exp(-delta * cooling);
      const mix = Math.min(0.22, delta * 9);
      const ratio = host.clientWidth / Math.max(1, host.clientHeight);
      let peak = 0;
      let change = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < columns; c++) {
          const i = r * columns + c;
          const around = (grid[c ? i - 1 : i]! + grid[c < columns - 1 ? i + 1 : i]! + grid[r ? i - columns : i]! + grid[r < rows - 1 ? i + columns : i]!) / 4;
          let v = (grid[i]! * (1 - mix) + around * mix) * keep;
          if (add > 0.001) {
            const dx = ((c + 0.5) / columns - x) * ratio;
            const dy = (r + 0.5) / rows - y;
            v += add * Math.exp(-(dx * dx + dy * dy) / spread);
          }
          v = v > 1 ? 1 : v < 0.002 ? 0 : v;
          change = Math.max(change, Math.abs(v - grid[i]!));
          next[i] = v;
          if (v > peak) peak = v;
        }
      }
      [grid, next] = [next, grid];
      warm = peak > 0;
      settled = over > 0 && change < 0.004;
      return warm || over > 0;
    },
    at(u, v) {
      const px = Math.max(0, Math.min(columns - 1.001, u * columns - 0.5));
      const py = Math.max(0, Math.min(rows - 1.001, v * rows - 0.5));
      const c = px | 0;
      const r = py | 0;
      const a = px - c;
      const b = py - r;
      const i = r * columns + c;
      return (grid[i]! * (1 - a) + grid[i + 1]! * a) * (1 - b) + (grid[i + columns]! * (1 - a) + grid[i + columns + 1]! * a) * b;
    },
    dispose() {
      host.removeEventListener("pointerdown", move);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointercancel", leave);
    },
  };
}
