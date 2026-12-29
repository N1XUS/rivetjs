/** The frost is computed on this area and stretched over the card. */
export const FROST_WIDTH = 340;
export const FROST_HEIGHT = 214;

/** One straight piece of a crystal. */
export interface Stroke {
  /** Where the piece begins, from the left. */
  x1: number;
  /** Where the piece begins, from the top. */
  y1: number;
  /** Where the piece ends, from the left. */
  x2: number;
  /** Where the piece ends, from the top. */
  y2: number;
  /** When the piece appears. Later pieces have larger numbers. */
  birth: number;
  /** How thick the piece is, at most `THICK`. */
  width: number;
}

const EDGE = 2 * (FROST_WIDTH + FROST_HEIGHT);
const SEEDS = 64;
const THICK = 1.15;
/** The length of one stroke. */
const PIECE = 3;
/** Side branches of ice leave at this angle. */
const SIXTH = Math.PI / 3;

/** A crystal, or a branch of one, before it grows. */
interface Twig {
  /** Where it starts, from the left. */
  x: number;
  /** Where it starts, from the top. */
  y: number;
  /** Where it grows to, in radians. */
  angle: number;
  /** How long it gets, in units of the area. */
  length: number;
  /** When its first stroke appears. */
  birth: number;
  /** How thick it is at its start. */
  width: number;
  /** 0 for a crystal on the edge, 1 for its branches, and so on. */
  depth: number;
}

/**
 * Grows crystals that start on the edges of the card and branch inwards. The strokes come in the order of their birth, so that a frame
 * only has to add the new ones. The same seed gives the same frost.
 */
export function growFrost(seed = 7): Stroke[] {
  const random = randomFrom(seed);
  const strokes: Stroke[] = [];

  /** Adds the strokes of a twig and of all its branches. */
  const grow = (twig: Twig): void => {
    const { length, width, depth } = twig;
    let { x, y, angle, birth } = twig;
    const steps = Math.ceil(length / PIECE);
    for (let i = 0; i < steps; i++) {
      angle += (random() - 0.5) * 0.09;
      const [x1, y1] = [x, y];
      x += Math.cos(angle) * PIECE;
      y += Math.sin(angle) * PIECE;
      strokes.push({ x1, y1, x2: x, y2: y, birth, width: width * (1 - (i / steps) * 0.7) });
      birth += 0.011;
      const hasBranches = depth <= 2 && i > 0 && i % 2 === 0;
      if (hasBranches) growSides({ x, y, angle, length: length - i * PIECE, birth, width, depth });
    }
  };

  /** Adds a branch to the left and to the right, where there is enough length left for one. */
  const growSides = (rest: Twig): void => {
    const side = rest.length * (rest.depth ? 0.36 : 0.42);
    if (side <= 4) return;
    for (const sign of [1, -1]) {
      if (random() <= 0.16) continue;
      grow({
        ...rest,
        angle: rest.angle + sign * SIXTH,
        length: side * (0.7 + random() * 0.5),
        width: rest.width * 0.68,
        depth: rest.depth + 1,
      });
    }
  };

  for (let i = 0; i < SEEDS; i++) {
    const { x, y, inwards } = edgeAt(((i + random() * 0.8) / SEEDS) * EDGE);
    // The cold comes from the lower right corner.
    const birth = Math.hypot(x - FROST_WIDTH, y - FROST_HEIGHT) / 900 + random() * 0.12;
    const angle = inwards + (random() - 0.5) * 1.3;
    grow({ x, y, angle, length: 14 + random() * random() * 84, birth, width: THICK, depth: 0 });
  }
  return strokes.sort((a, b) => a.birth - b.birth);
}

/** A place on the edge of the card. */
interface EdgePlace {
  /** How far from the left edge, in pixels. */
  x: number;
  /** How far from the upper edge, in pixels. */
  y: number;
  /** The direction into the card, in radians. */
  inwards: number;
}

/** Finds a place on the edge, counted along all four sides from the upper left corner. */
function edgeAt(along: number): EdgePlace {
  const [right, bottom, left] = [FROST_WIDTH, FROST_WIDTH + FROST_HEIGHT, 2 * FROST_WIDTH + FROST_HEIGHT];
  if (along < right) return { x: along, y: 0, inwards: Math.PI / 2 };
  if (along < bottom) return { x: FROST_WIDTH, y: along - right, inwards: Math.PI };
  if (along < left) return { x: along - bottom, y: FROST_HEIGHT, inwards: -Math.PI / 2 };
  return { x: 0, y: along - left, inwards: 0 };
}

/** Creates a source of numbers from 0 to 1 that are the same every time. */
const randomFrom = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** So many different widths are drawn: strokes that are close in width go together. */
const WIDTHS = 6;

/** Draws the strokes `from` up to `to`, in the color that the context has. */
export function drawFrost(
  context: CanvasRenderingContext2D,
  strokes: readonly Stroke[],
  from: number,
  to: number,
): void {
  const paths = new Map<number, Path2D>();
  for (let i = from; i < to; i++) {
    const { x1, y1, x2, y2, width } = strokes[i]!;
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
