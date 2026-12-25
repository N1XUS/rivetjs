// Frost: crystals that start on the edges of a card and branch inwards. Grown once as a list of strokes with a time of birth, then
// drawn in that order, so a frame only adds the strokes that are new.

/** The frost is computed on this area and stretched over the card. */
export const FROST_WIDTH = 340;
export const FROST_HEIGHT = 214;

/** x, y, x, y, time of birth, width. */
export type Stroke = readonly [number, number, number, number, number, number];

const EDGE = 2 * (FROST_WIDTH + FROST_HEIGHT);
const SEEDS = 64;
const THICK = 1.15;
/** Side branches of ice leave at this angle. */
const SIXTH = Math.PI / 3;

/** The same card freezes the same way every time. */
const randomFrom = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function growFrost(seed = 7): Stroke[] {
  const random = randomFrom(seed);
  const strokes: Stroke[] = [];
  const branch = (x: number, y: number, angle: number, length: number, birth: number, width: number, depth: number): void => {
    const steps = Math.ceil(length / 3);
    for (let i = 0; i < steps; i++) {
      angle += (random() - 0.5) * 0.09;
      const nextX = x + Math.cos(angle) * 3;
      const nextY = y + Math.sin(angle) * 3;
      strokes.push([x, y, nextX, nextY, birth, width * (1 - (i / steps) * 0.7)]);
      x = nextX;
      y = nextY;
      birth += 0.011;
      if (depth > 2 || i === 0 || i % 2) continue;
      const side = (length - i * 3) * (depth ? 0.36 : 0.42);
      if (side <= 4) continue;
      for (const sign of [1, -1]) if (random() > 0.16) branch(x, y, angle + sign * SIXTH, side * (0.7 + random() * 0.5), birth, width * 0.68, depth + 1);
    }
  };
  for (let i = 0; i < SEEDS; i++) {
    const along = ((i + random() * 0.8) / SEEDS) * EDGE;
    const [x, y, inwards] =
      along < FROST_WIDTH
        ? [along, 0, Math.PI / 2]
        : along < FROST_WIDTH + FROST_HEIGHT
          ? [FROST_WIDTH, along - FROST_WIDTH, Math.PI]
          : along < 2 * FROST_WIDTH + FROST_HEIGHT
            ? [along - FROST_WIDTH - FROST_HEIGHT, FROST_HEIGHT, -Math.PI / 2]
            : [0, along - 2 * FROST_WIDTH - FROST_HEIGHT, 0];
    // The cold comes from the lower right corner.
    const birth = Math.hypot(x - FROST_WIDTH, y - FROST_HEIGHT) / 900 + random() * 0.12;
    branch(x, y, inwards + (random() - 0.5) * 1.3, 14 + random() * random() * 84, birth, THICK, 0);
  }
  return strokes.sort((a, b) => a[4] - b[4]);
}

/** Strokes this close in width are drawn together. */
const WIDTHS = 6;

/** Draws `strokes[from]` up to `strokes[to]`, in the present colour of `context`. */
export function drawFrost(context: CanvasRenderingContext2D, strokes: readonly Stroke[], from: number, to: number): void {
  const paths = new Map<number, Path2D>();
  for (let i = from; i < to; i++) {
    const [x1, y1, x2, y2, , width] = strokes[i]!;
    const level = Math.max(1, Math.round((width / THICK) * WIDTHS));
    let path = paths.get(level);
    if (!path) paths.set(level, (path = new Path2D()));
    path.moveTo(x1, y1);
    path.lineTo(x2, y2);
  }
  for (const [level, path] of paths) {
    context.globalAlpha = 0.22 + (0.4 * level) / WIDTHS;
    context.lineWidth = (level / WIDTHS) * THICK;
    context.stroke(path);
  }
}
