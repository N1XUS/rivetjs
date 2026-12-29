/** How many points the surface has. */
export const POINTS = 28;
/** Each frame is counted in so many steps, because the ties between the points are stiff. */
export const PARTS = 4;
/** Below this height the surface has let go of a drop, in pixels. */
const LET_GO = 0.4;

/** A drop that hangs above the surface and holds on to it. */
interface Pull {
  /** Where it hangs, 0 to 1 of the width. */
  x: number;
  /** How far it pulls the surface up, in pixels. */
  height: number;
}

/** Places on the surface, 0 to 1 of the width, of each point. */
const placeOf = (i: number): number => i / (POINTS - 1);

/**
 * A row of points tied to their neighbors: a falling drop sends real waves to the glass and back. It knows nothing of the page. Heights
 * are pixels from the still surface, downwards.
 */
export function createWaves() {
  const heights = new Float32Array(POINTS);
  const speeds = new Float32Array(POINTS);
  /** The surface sticks to a drop above this place. */
  let pulled: Pull | undefined;

  /** Pulls each point towards its neighbors and back to the still surface. */
  const swing = (seconds: number): void => {
    for (let i = 0; i < POINTS; i++) {
      const before = heights[Math.max(0, i - 1)]!;
      const after = heights[Math.min(POINTS - 1, i + 1)]!;
      const ties = (before + after - 2 * heights[i]!) * 2600;
      speeds[i]! += (ties - 34 * heights[i]! - 2.6 * speeds[i]!) * seconds;
    }
    for (let i = 0; i < POINTS; i++) heights[i]! += speeds[i]! * seconds;
  };

  /** Draws the surface up to the drop that hangs above it. */
  const stick = (x: number, height: number, seconds: number): void => {
    for (let i = 0; i < POINTS; i++) {
      const away = (placeOf(i) - x) / 0.16;
      const near = Math.exp(-away * away);
      heights[i]! += (-height * near - heights[i]!) * Math.min(1, seconds * 26) * near;
    }
  };

  return {
    /** Pixels of each point from the still surface, downwards. */
    heights: heights as Readonly<Float32Array>,

    /** Something breaks through the surface at `x`, 0 to 1 of the width. */
    hit(x: number, force: number): void {
      for (let i = 0; i < POINTS; i++) {
        const away = (placeOf(i) - x) / 0.13;
        speeds[i]! += force * Math.exp(-away * away) * (1 - 0.9 * away * away);
      }
    },

    /** Lets the surface stick to a drop above `x`. Returns whether it does: a drop too near lets go at once. */
    pull(x: number, height: number): boolean {
      pulled = height > LET_GO ? { x, height } : undefined;
      return pulled !== undefined;
    },

    /** Moves on by one frame. */
    step(seconds: number): void {
      const part = seconds / PARTS;
      for (let n = 0; n < PARTS; n++) {
        swing(part);
        if (pulled) stick(pulled.x, pulled.height, part);
      }
      if (pulled && (pulled.height *= Math.exp(-6 * seconds)) < LET_GO) pulled = undefined;
    },

    /** Tells how much still moves. Near 0 nobody sees it any more. */
    energy(): number {
      let energy = pulled ? 1 : 0;
      for (let i = 0; i < POINTS; i++) energy += Math.abs(heights[i]!) * 0.2 + Math.abs(speeds[i]!) * 0.02;
      return energy;
    },

    /** Makes the surface flat at once. */
    rest(): void {
      heights.fill(0);
      speeds.fill(0);
      pulled = undefined;
    },
  };
}
