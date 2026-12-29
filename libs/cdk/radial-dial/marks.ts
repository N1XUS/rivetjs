import { clamp, reducesMotion } from "../gestures/index.tsx";
import { dialAngle, markLit, markNear, SWEEP, type DialRange } from "./scale.ts";

/** Milliseconds from mark to mark for the wave. */
const WAVE = 9;
/** How fast a mark that was passed shrinks back, per second. */
const COOLING = 6;
/** A warm mark is this share as long as one right at the pointer. */
const WARM_LENGTH = 0.7;
/** After a pause this long the first picture does not make up for the time, in milliseconds. */
const PAUSE = 100;

/** A mark of the scale and how it was drawn last. */
interface Mark {
  /** The element that gets `--near` and `--lit`. */
  node: HTMLElement;
  /** Degrees from the first mark of the scale. */
  angle: number;
  /** 1 when the pointer or the wave has just passed it, then down to 0. */
  warm: number;
  /** The `--near` it has, to write only changes. */
  near: string;
  /** The `--lit` it has, to write only changes. */
  lit: string;
}

/** The pointer the marks are drawn for. */
interface Pointer {
  /** Where it is seen, in degrees from the first mark. */
  angle(): number;
  /** Whether it draws every frame by itself right now. */
  isMoving(): boolean;
}

/** The marks around the dial: they grow near the pointer, light up behind it and shrink back after it went by. */
export function createMarks(root: HTMLElement, range: DialRange, pointer: Pointer) {
  const view = root.ownerDocument.defaultView!;
  let marks: Mark[] = [];
  /** Degrees from one mark to the next. */
  let gap = SWEEP;
  /** The mark the pointer was at in the last frame. */
  let passed = 0;
  let frame = 0;
  let last = 0;
  /** When the wave began, zero without one, and how many marks it has reached. */
  const wave = { from: 0, reached: 0 };

  /** The place of the mark nearest to an angle. */
  const markAt = (angle: number): number => clamp(Math.round(angle / gap), 0, marks.length - 1);

  /** Warms the marks that the wave has come to since the last frame. */
  const spreadWave = (mark: Mark, place: number, now: number): void => {
    if (!wave.from || place < wave.reached || now - wave.from < place * WAVE) return;
    mark.warm = 1;
    wave.reached = place + 1;
  };

  /** Draws all marks for where the pointer is. Tells whether any of them still shrinks back. */
  const paint = (now = performance.now()): boolean => {
    const cooled = Math.exp(-COOLING * Math.min(0.034, (now - last) / 1000));
    last = now;
    const angle = pointer.angle();
    let isWarm = wave.from > 0;
    marks.forEach((mark, place) => {
      spreadWave(mark, place, now);
      mark.warm = mark.warm > 0.02 ? mark.warm * cooled : 0;
      if (mark.warm) isWarm = true;
      const near = Math.max(markNear(mark.angle, angle), mark.warm * WARM_LENGTH).toFixed(2);
      const lit = markLit(mark.angle, angle, gap).toFixed(2);
      if (near !== mark.near) mark.node.style.setProperty("--near", (mark.near = near));
      if (lit !== mark.lit) mark.node.style.setProperty("--lit", (mark.lit = lit));
    });
    if (wave.reached >= marks.length) wave.from = 0;
    return isWarm;
  };

  /** Draws once in the next frame, however many moves the finger makes until then. Goes on while marks shrink back. */
  const queuePaint = (): void => {
    if (frame) return;
    if (performance.now() - last > PAUSE) last = performance.now();
    frame = view.requestAnimationFrame((now) => {
      frame = 0;
      if (paint(now) && !pointer.isMoving()) queuePaint();
    });
  };

  return {
    paint,
    queuePaint,
    /** Finds the marks on the page again, after they were drawn for another range. */
    read(): void {
      marks = [...root.querySelectorAll<HTMLElement>("[data-dial-mark]")].map((node) => ({
        node,
        angle: dialAngle(Number(node.dataset.at), range),
        warm: 0,
        near: "",
        lit: "",
      }));
      gap = marks.length > 1 ? marks[1]!.angle - marks[0]!.angle : SWEEP;
    },
    /** Puts the pointer at an angle without a trace on the way there. */
    standAt(angle: number): void {
      passed = markAt(angle);
    },
    /** Moves the pointer on. The marks it went by are still large for a moment. */
    passTo(angle: number): void {
      const mark = markAt(angle);
      if (mark === passed) return;
      if (!reducesMotion())
        for (let i = Math.min(mark, passed); i <= Math.max(mark, passed); i++)
          if (marks[i]) marks[i]!.warm = 1;
      passed = mark;
    },
    /** Lets every mark grow once, one after the other. */
    startWave(): void {
      last = wave.from = performance.now();
      wave.reached = 0;
      queuePaint();
    },
    /** Drops the drawing that was still to come. */
    destroy: (): void => view.cancelAnimationFrame(frame),
  };
}
