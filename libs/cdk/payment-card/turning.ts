import { clamp, springSamples, springValue } from "../gestures/index.tsx";
import type { CardParts } from "./parts.ts";
import { createTilt } from "./tilt.ts";
import type { PaymentCardOptions } from "./types.ts";

/** Degrees for each pixel the finger goes sideways. */
const GEAR = 0.62;
/** Degrees per second. Faster, and nobody sees a card any more. */
const FASTEST = 1700;
/** A throw lands where this much of its speed, in seconds, would take it. */
const REACH = 0.24;
const PRESSED = { stiffness: 90, damping: 14 };
const THROWN = { stiffness: 70, damping: 11 };
const PRECISION = 0.4;

/** A flight to a face. */
interface Flight {
  /** How hard the card is pulled to its place. */
  stiffness: number;
  /** How soon it stops swinging there. */
  damping: number;
  /** Degrees per second at the start. @default the speed it has */
  velocity?: number;
}

/**
 * Turns the card on its vertical axis. A finger moves it, a throw spins it, and it comes to rest on a face. `parts` is read whenever a
 * picture is drawn.
 */
export function createTurning(parts: () => CardParts, options: PaymentCardOptions) {
  const tilt = createTilt();
  let isBack = false;
  let isAimedAtBack = false;
  /** Where the card lies, or flies to. */
  let goal = 0;
  /** The angle at which the finger took it. */
  let taken = 0;

  const angle = springValue(0, {
    precision: PRECISION,
    pose(degrees, ms) {
      const { body, front, back } = parts();
      const isAway = looksAway(degrees);
      const styles: [HTMLElement, Record<string, string>][] = [];
      if (body) styles.push([body, { transform: transformOf(degrees, tilt.at(ms)) }]);
      // Safari keeps parts of a face visible that looks away, so the faces change while the card stands on its edge.
      if (front) styles.push([front, { visibility: isAway ? "hidden" : "visible" }]);
      if (back) styles.push([back, { visibility: isAway ? "visible" : "hidden" }]);
      return styles;
    },
    follow(degrees) {
      const isAway = looksAway(degrees);
      if (isAway === isBack) return;
      isBack = isAway;
      options.onTurn?.(isAway);
    },
  });

  /** Tells the app which face is going to be seen, when it is another one. */
  const aimAt = (degrees: number): void => {
    const next = looksAway(degrees);
    if (next === isAimedAtBack) return;
    isAimedAtBack = next;
    options.onAim?.(next);
  };

  /** Takes the card out of the air. The tilt first: stopping the angle draws both. */
  const stop = (): void => {
    tilt.hold();
    angle.stop();
  };

  /** Puts the card down. After many turns its numbers get small again. */
  const land = (target: number): void => {
    tilt.reset();
    if (Math.abs(target) >= 360) {
      goal = target % 360;
      angle.set(goal);
    }
    options.onRest?.(looksAway(target));
  };

  /** Lets the card fly to an angle where it lies on a face. */
  const flyTo = (target: number, { velocity = angle.velocity(), ...spring }: Flight): void => {
    stop();
    goal = target;
    const tilts = tilt.release();
    const samples = springSamples(angle.get(), target, { ...spring, velocity, precision: PRECISION });
    // Both end together, or the tilt would jump at the end.
    while (samples.length < tilts) samples.push(target);
    tilt.start();
    aimAt(target);
    angle.to(target, { samples, onRest: () => land(target) });
    // What stays when the flight is over is level.
    const { body } = parts();
    if (body) body.style.transform = transformOf(goal, 0);
  };

  return {
    /** Whether the back can be seen right now. */
    get isBack(): boolean {
      return isBack;
    },

    /** How far the card is turned, in degrees. */
    get angle(): number {
      return angle.get();
    },

    /** Turns to a face. On its way already, the card takes the nearer place where that face shows. */
    turnTo(next = !isAimedAtBack): void {
      const isThere = next === isAimedAtBack && !angle.isMoving && goal === angle.get();
      if (isThere) return;
      if (angle.isMoving) return flyTo(nearestPlace(angle.get(), next), PRESSED);
      flyTo(next === isAimedAtBack ? goal : goal + 180, PRESSED);
    },

    /** Takes the card for a finger. */
    grab(): void {
      stop();
      taken = angle.get();
    },

    /** Moves the card with the finger, which has gone so many pixels since `grab`. */
    drag(x: number, y: number): void {
      tilt.lean(y);
      const degrees = taken + x * GEAR;
      aimAt(degrees);
      angle.set(degrees);
    },

    /** Lets go of the card at the speed of the finger, in pixels per second. */
    release(vx: number): void {
      const velocity = clamp(vx * GEAR, -FASTEST, FASTEST);
      const landing = angle.get() + velocity * REACH;
      flyTo(Math.round(landing / 180) * 180, { ...THROWN, velocity });
    },

    stop,
  };
}

/** Tells whether the back shows at an angle. */
const looksAway = (degrees: number): boolean => Math.abs(Math.round(degrees / 180)) % 2 === 1;

/** Writes the turn and the tilt of the body for CSS. */
const transformOf = (degrees: number, tilt: number): string =>
  `rotateY(${degrees.toFixed(2)}deg) rotateX(${tilt.toFixed(2)}deg)`;

/** Finds the angle next to this one at which the card lies on the wanted face. */
function nearestPlace(degrees: number, isBack: boolean): number {
  const face = isBack ? 180 : 0;
  return Math.round((degrees - face) / 360) * 360 + face;
}
