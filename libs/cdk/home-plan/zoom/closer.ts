import { clamp, resist, springValue } from "../../gestures/index.tsx";
import type { Spot } from "./types.ts";

/** The closest one can get, in times of the whole picture. */
export const MOST = 6;
const SETTLE = { stiffness: 210, damping: 27 };
const GLIDE = { stiffness: 34, damping: 11.5 };
/** How far the picture follows past an edge at most, in pixels. */
const PAST_EDGE = 60;
/** How far a release carries the picture, in seconds of its speed. */
const CARRY = 0.32;

/** The picture as it is enlarged and moved, with every way to change that. */
export type Closer = ReturnType<typeof createCloser>;

/**
 * Creates the state of the zoom: a point of the picture is at `scale` times itself plus `x` and `y`. Fingers write directly, 1:1; springs
 * start when they let go, with their speed.
 */
export function createCloser(root: HTMLElement, onChange: () => void) {
  const zoom = springValue(1, { precision: 0.002 });
  const x = springValue(0, { precision: 0.1 });
  const y = springValue(0, { precision: 0.1 });
  const springs = [zoom, x, y];
  let goal = 1;

  /** Keeps one side of the picture on the edge of the card or outside of it, so that it always covers the card. */
  const inside = (move: number, scale: number, side: number): number => clamp(move, side * (1 - scale), 0);

  /** Lets the picture come to rest at a scale and a place, with the speed of the fingers. */
  const settle = (scale: number, [toX, toY]: Spot, [speedX, speedY]: Spot = [0, 0]): void => {
    goal = scale;
    zoom.to(scale, SETTLE);
    const isGliding = speedX !== 0 || speedY !== 0;
    x.to(inside(toX, scale, root.clientWidth), isGliding ? { ...GLIDE, velocity: speedX } : SETTLE);
    y.to(inside(toY, scale, root.clientHeight), isGliding ? { ...GLIDE, velocity: speedY } : SETTLE);
    onChange();
  };

  /** Moves the picture with the fingers. Past an edge it follows less and less. */
  const follow = (scale: number, [toX, toY]: Spot): void => {
    const edgeX = scale > 1 ? inside(toX, scale, root.clientWidth) : toX;
    const edgeY = scale > 1 ? inside(toY, scale, root.clientHeight) : toY;
    x.set(edgeX + resist(toX - edgeX, PAST_EDGE));
    y.set(edgeY + resist(toY - edgeY, PAST_EDGE));
  };

  /** Where the picture has to be at another scale, so that this spot stays where it is. */
  const around = (spot: Spot, scale: number): Spot => {
    const share = scale / zoom.get();
    return [spot[0] + (x.get() - spot[0]) * share, spot[1] + (y.get() - spot[1]) * share];
  };

  const closer = {
    springs,
    /** The middle of the root, which stays in place when nobody points anywhere. */
    middle: (): Spot => [root.clientWidth / 2, root.clientHeight / 2],
    /** How close it is going to be. */
    goal: (): number => goal,
    /** Whether it is closer than the whole picture, or going there. */
    isCloser: (): boolean => goal > 1.01,
    /** How the picture is zoomed at this moment. */
    now: () => ({ scale: zoom.get(), x: x.get(), y: y.get() }),

    /** Holds the picture still where it is. */
    stop(): void {
      for (const spring of springs) spring.stop();
    },
    /** Holds the picture still, but lets it come to its scale. */
    stopMoving(): void {
      x.stop();
      y.stop();
    },

    /** Moves the picture at once where one finger pushes it. */
    push(to: Spot): void {
      follow(zoom.get(), to);
      onChange();
    },
    /** Puts the picture at once where two fingers want it. */
    pinch(scale: number, to: Spot): void {
      zoom.set(scale);
      follow(scale, to);
      goal = clamp(scale, 1, MOST);
      onChange();
    },

    /** Goes closer or farther around a spot, with springs. */
    by(factor: number, spot: Spot): void {
      const scale = clamp(goal * factor, 1, MOST);
      settle(scale, around(spot, scale));
    },
    /** Goes closer or farther around a spot at once, as a trackpad does in small steps. */
    byNow(factor: number, spot: Spot): void {
      const scale = clamp(zoom.get() * factor, 1, MOST);
      const [toX, toY] = around(spot, scale);
      goal = scale;
      zoom.set(scale);
      x.set(inside(toX, scale, root.clientWidth));
      y.set(inside(toY, scale, root.clientHeight));
      onChange();
    },

    /** Comes to rest after two fingers were lifted. Nearly the whole picture becomes the whole one. */
    release(speed: Spot): void {
      const scale = clamp(zoom.get(), 1, MOST);
      const [toX, toY] = around(closer.middle(), scale);
      settle(scale < 1.06 ? 1 : scale, [toX + speed[0] * CARRY, toY + speed[1] * CARRY], speed);
    },
    /** Comes to rest after one finger has pushed the picture. */
    glide(speed: Spot): void {
      settle(goal, [x.get() + speed[0] * CARRY, y.get() + speed[1] * CARRY], speed);
    },

    /** Goes back to the whole picture. */
    reset(): void {
      if (goal !== 1 || zoom.get() !== 1) settle(1, [0, 0]);
    },
  };
  return closer;
}
