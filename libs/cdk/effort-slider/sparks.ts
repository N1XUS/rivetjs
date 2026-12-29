import { sparkBurst, throwSparks } from "../effects/sparks/index.tsx";
import type { Spark, SparkRoom } from "../effects/sparks/index.tsx";
import { addLayer } from "./layer.ts";

/** Shortest time between two bursts: a thumb that is pulled to and fro over the edge does not make a cloud. */
const PAUSE = 350;

/** How the sparks leave the thumb. */
interface BurstWay {
  /** Speed sideways that they take along, in pixels per second. */
  push: number;
  /** Where most of them go: `-1` to the left, `1` to the right. */
  side: -1 | 1;
}

/** Throws the sparks of the last level into a layer over the ground. */
export function createSparks(ground: HTMLElement, colors: readonly string[]) {
  let layer: HTMLElement | undefined;
  let last = -PAUSE;

  /** Throws copies of a shape, unless others were thrown a moment ago. */
  const fly = (makeSparks: (room: LayerRoom) => Spark[], shape: Element | null | undefined): void => {
    const now = performance.now();
    if (!shape || now - last < PAUSE) return;
    last = now;
    layer ??= addLayer(ground, "sparks");
    const room = roomOf(layer);
    throwSparks(layer, makeSparks(room), room, shape);
  };

  return {
    /** Lets sparks leave the thumb when the last level is reached. */
    burst(thumb: Element, way: BurstWay): void {
      fly((room) => sparkBurst(...room.middleOf(thumb), { colors, ...way }), thumb.querySelector("svg"));
    },

    /** Lets the stars of the line lose their hold and drop. */
    drop(stars: readonly Element[]): void {
      fly(
        (room) => stars.map((star, i) => fallingStar(room.middleOf(star), i, stars.length, colors)),
        stars[0]?.querySelector("svg") ?? stars[0],
      );
    },

    /** Takes the layer away with all sparks in it. */
    destroy: () => layer?.remove(),
  };
}

/** The walls of the layer, and where a part of the page is in it. */
interface LayerRoom extends SparkRoom {
  /** The middle of a part, in pixels of the layer. */
  middleOf(part: Element): [number, number];
}

/** Measures the layer. A page may be scaled, so places are worked back to pixels of the layer. */
const roomOf = (layer: HTMLElement): LayerRoom => {
  const { offsetHeight, offsetWidth } = layer;
  const box = layer.getBoundingClientRect();
  const scale = box.width / offsetWidth || 1;
  const room: LayerRoom = {
    left: 0,
    right: offsetWidth,
    floor: offsetHeight,
    middleOf(part) {
      const own = part.getBoundingClientRect();
      return [(own.left + own.width / 2 - box.left) / scale, (own.top + own.height / 2 - box.top) / scale];
    },
  };
  return room;
};

/** One star of the line on its way down, in the colour of its place. The last ones go first. */
const fallingStar = (
  [x, y]: [number, number],
  i: number,
  count: number,
  colors: readonly string[],
): Spark => ({
  x,
  y,
  vx: (Math.random() - 0.5) * 90,
  vy: -30 - Math.random() * 60,
  size: 8 + (i % 3) * 2,
  spin: (Math.random() - 0.5) * 700,
  life: 0.9 + Math.random() * 0.4,
  color: colors[Math.min(colors.length - 1, Math.floor((i / count) * colors.length * 1.1))],
  delay: (count - 1 - i) * 0.028,
});
