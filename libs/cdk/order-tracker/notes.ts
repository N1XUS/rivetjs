import {
  animateAfter,
  clamp,
  reducesMotion,
  samplesDuration,
  springCurve,
  springSamples,
} from "../gestures/index.tsx";
import { partIn } from "./parts.ts";
import type { OrderParts } from "./parts.ts";
import type { OrderNoteView, OrderTrackerOptions } from "./types.ts";

const SPRING = { stiffness: 320, damping: 32 };
/** The others make room before a new note is seen. */
const WAIT = 60;

/** Notes on their way through the rows. */
interface Move {
  /** The places for notes. They stay where they are. */
  rows: readonly HTMLElement[];
  /** What stood in the rows before. */
  old: readonly OrderNoteView[];
  /** What stands in the rows now. */
  now: readonly OrderNoteView[];
  /** Where each row was on the screen before, in pixels. */
  tops: readonly number[];
}

/** The rows stay, the notes move through them: a new one comes in at the top, and the last one leaves at the bottom. */
export function createNotes(parts: OrderParts, { onNotes }: Pick<OrderTrackerOptions, "onNotes">) {
  const slides = new WeakMap<HTMLElement, Animation>();
  let turn = 0;

  /** Lets every note come from the row it was in, and a new one from above. */
  const slide = ({ rows, old, now, tops }: Move): void => {
    for (const row of rows) slides.get(row)?.cancel();
    const places = rows.map(topOf);
    rows.slice(0, now.length).forEach((row, i) => {
      const was = old.findIndex((note) => note.key === now[i]!.key);
      const way = was < 0 ? undefined : tops[was]! - places[i]!;
      const animation = way === undefined ? fadeIn(row) : slideFrom(row, way);
      if (animation) slides.set(row, animation);
    });
  };

  return {
    /** Writes the notes into the rows. What an app draws in them gets a moment to change, too. */
    write(notes: readonly OrderNoteView[], before: readonly OrderNoteView[]): void {
      const rows = parts.all("note");
      const [now, old] = [notes.slice(0, rows.length), before.slice(0, rows.length)];
      if (!rows.length || isSameNotes(old, now)) return;
      const isStill = reducesMotion() || !rows[0]!.animate;
      const tops = isStill ? [] : rows.map(topOf);
      rows.forEach((row, i) => writeNote(row, now[i]));
      onNotes?.(notes);
      if (isStill) return;
      const move: Move = { rows, old, now, tops };
      if (!onNotes) return slide(move);
      const mine = ++turn;
      queueMicrotask(() => mine === turn && slide(move));
    },

    /** Forgets a motion that has not begun yet. */
    destroy: (): void => void turn++,
  };
}

/** Tells whether the same notes stand in the same rows. */
const isSameNotes = (old: readonly OrderNoteView[], now: readonly OrderNoteView[]): boolean =>
  old.length === now.length &&
  old.every(({ key, isProblem }, i) => key === now[i]!.key && isProblem === now[i]!.isProblem);

/** Writes one note into its row, or empties the row. What an app draws in it stays untouched. */
function writeNote(row: HTMLElement, note: OrderNoteView | undefined): void {
  row.toggleAttribute("data-none", !note);
  if (!note) return;
  row.toggleAttribute("data-problem", note.isProblem);
  const time = partIn<HTMLTimeElement>(row, "time");
  if (time) {
    time.dateTime = note.dateTime;
    time.textContent = note.time;
  }
  const text = partIn(row, "text");
  if (text) text.textContent = note.text;
}

/** Lets a new note come in from a little above. */
function fadeIn(row: HTMLElement): Animation {
  const curve = springCurve(SPRING.stiffness, SPRING.damping);
  const frames = curve.map((at) => ({
    opacity: clamp(at * 1.4, 0, 1),
    transform: `translate3d(0, ${(-10 * (1 - at)).toFixed(2)}px, 0)`,
  }));
  return animateAfter(row, WAIT, frames, { duration: samplesDuration(curve) });
}

/** Lets a note slide `way` pixels to its row. Nothing happens when it is there already. */
function slideFrom(row: HTMLElement, way: number): Animation | undefined {
  if (Math.abs(way) < 0.5) return undefined;
  const samples = springSamples(way, 0, SPRING);
  const frames = samples.map((y) => ({ transform: `translate3d(0, ${y.toFixed(2)}px, 0)` }));
  return animateAfter(row, 0, frames, { duration: samplesDuration(samples) });
}

/** Measures where a row stands on the screen. */
const topOf = (row: HTMLElement): number => row.getBoundingClientRect().top;
