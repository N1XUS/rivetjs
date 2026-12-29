/** Moves that are looked at: older ones say nothing about the speed now. */
const REMEMBERED = 4;
/** A finger that rested this long has no speed any more, in milliseconds. */
const REST = 120;
const FASTEST = 900;

/** Where a finger was at one moment. */
interface Place {
  /** Milliseconds on the clock of the event. */
  time: number;
  /** Pixels from the left side of the window. */
  x: number;
}

/** Follows the finger on the slider: its speed is the push of the sparks. */
export function createFingerSpeed(root: HTMLElement) {
  let trail: Place[] = [];

  /** Remembers the last few places of the first finger. */
  const onMove = (event: PointerEvent): void => {
    if (!event.isPrimary) return;
    trail.push({ time: event.timeStamp, x: event.clientX });
    if (trail.length > REMEMBERED) trail.shift();
  };
  root.addEventListener("pointermove", onMove, { passive: true });

  return {
    /** Pixels per second sideways, `0` for a finger that rests or a key. */
    get(): number {
      const [from, to] = [trail[0], trail.at(-1)];
      if (!from || !to || to.time <= from.time || performance.now() - to.time > REST) return 0;
      const speed = ((to.x - from.x) / (to.time - from.time)) * 1000;
      return Math.max(-FASTEST, Math.min(FASTEST, speed));
    },

    /** Forgets the way so far, once a level was reached or left. */
    reset(): void {
      trail = [];
    },

    /** Stops listening to the finger on the slider. */
    destroy: () => root.removeEventListener("pointermove", onMove),
  };
}
