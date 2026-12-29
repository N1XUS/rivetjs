import { attachDrag, clamp, directionOf, tick } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import { pageKey } from "../keys/big-step.ts";
import type { Bar } from "./bar.ts";
import type { Ledger } from "./ledger.ts";
import type { Part } from "./parts.ts";
import { GAP } from "./pose.ts";
import type { SplitBillOptions } from "./types.ts";

/** Nobody gets less than this part of the money of two neighbors by dragging. */
const LEAST = 0.02;
/** Around the middle of two neighbors a line sticks, so many parts of the total to each side. */
const STICKY = 0.012;
const STEP = 10;
/** A key moves so many steps. */
const KEY_STEPS = 10;
/** Page up and page down move so many times as much as an arrow. */
const PAGE = 5;
const LET_GO = { stiffness: 420, damping: 40 };

/** What the lines need from the rest of the bill. */
interface LinesNeeds {
  /** The element of the whole bill. It says which way the language runs. */
  root: HTMLElement;
  /** The options of the app, read anew each time. */
  options: SplitBillOptions;
  /** Who takes part and what they pay. */
  ledger: Ledger;
  /** The bar that the lines are on. */
  bar: Bar;
  /** Looks for the parts again. */
  look: () => void;
  /** The lines as the page has them, one place for each person. */
  handles: () => readonly Part[];
  /** Amounts have changed under a finger or by a key. `isDone`: the change is over. */
  onMove: (isDone: boolean) => void;
  /** The finger let go of a line. */
  onLetGo: () => void;
}

/** Moves the lines between neighbors, by finger and by key. A line belongs to the person after it. */
export function createLines(needs: LinesNeeds) {
  const { root, options, ledger, bar, look, handles } = needs;
  const drags = new Map<HTMLElement, Gesture>();

  /** The two people at a line and their money. */
  const pairAt = (i: number) => {
    const before = ledger.before(i);
    const both = ledger.amounts[before]! + ledger.amounts[i]!;
    const least = Math.min(both / 2, Math.max(both * LEAST, 1));
    return { before, both, least, half: Math.ceil(both / 2) };
  };

  /** Tells whether the line before this person can be moved. */
  const canMove = (i: number): boolean =>
    i >= 0 && !options.isDisabled && ledger.isIn(i) && ledger.before(i) >= 0;

  /** Lets the one before the line pay `amount`, in whole steps. Returns whether anything has changed. */
  const slide = (i: number, amount: number, isSticky: boolean): boolean => {
    const { before, both, least, half } = pairAt(i);
    const step = options.step ?? STEP;
    const isNearHalf = Math.abs(amount - both / 2) < Math.max(STICKY * options.total, step / 2);
    const stepped = Math.round(clamp(amount, least, both - least) / step) * step;
    const next = Math.round(clamp(isSticky && isNearHalf ? half : stepped, least, both - least));
    if (next === ledger.amounts[before]) return false;
    if (next === half && !options.isSilent) tick(8);
    ledger.setPair(before, i, next);
    return true;
  };

  /** Shows the line under the finger. The amounts go in steps, the line does not: only the middle holds it. */
  const placeLine = (i: number, wanted: number): void => {
    const { before, both, least, half } = pairAt(i);
    const isInMiddle = ledger.amounts[before] === half;
    const exact = isInMiddle ? both / 2 : clamp(wanted, least, both - least);
    const shares = [...ledger.shares];
    const total = options.total || 1;
    shares[before] = exact / total;
    shares[i] = (both - exact) / total;
    bar.place(shares);
  };

  /** Attaches the finger to one line. */
  const dragOf = (handle: HTMLElement): Gesture => {
    let i = -1;
    let start = 0;
    /** Where the finger was when `start` was read. */
    let origin = 0;
    /** Pixels for the whole sum, less than 0 where the language runs from right to left. */
    let room = 1;
    return attachDrag(handle, {
      // The line belongs to the finger in every direction.
      threshold: 2,
      canStart() {
        i = handles().indexOf(handle);
        return canMove(i);
      },
      onStart() {
        look();
        bar.hold();
        room = Math.max(1, bar.width - GAP * (ledger.count() - 1)) * directionOf(root);
        start = ledger.amounts[ledger.before(i)]!;
        origin = 0;
        handle.setAttribute("data-dragging", "");
      },
      onMove({ x }) {
        const now = handles().indexOf(handle);
        if (!canMove(now)) return;
        // Somebody came or left: the line has another number and other money beside it.
        if (now !== i) [i, start, origin] = [now, ledger.amounts[ledger.before(now)]!, x];
        const wanted = start + ((x - origin) / room) * options.total;
        const hasChanged = slide(i, wanted, true);
        placeLine(i, wanted);
        if (hasChanged) needs.onMove(false);
      },
      onEnd() {
        handle.removeAttribute("data-dragging");
        bar.moveTo(ledger.shares, LET_GO);
        needs.onLetGo();
      },
    });
  };

  return {
    /** Keeps one drag for each line that is on the page now. */
    use(now: readonly Part[]): void {
      for (const [handle, drag] of drags) {
        if (now.includes(handle)) continue;
        drag.destroy();
        drags.delete(handle);
      }
      for (const handle of now) if (handle && !drags.has(handle)) drags.set(handle, dragOf(handle));
    },

    /** Takes a `pointerdown` that came before the drag was attached. */
    press(event: PointerEvent): void {
      const handle = lineOf(event);
      if (handle) drags.get(handle)?.press(event);
    },

    /** Moves the line that has the focus, when the key is one for it. */
    key(event: KeyboardEvent): void {
      look();
      const handle = lineOf(event);
      const i = handle ? handles().indexOf(handle) : -1;
      const before = ledger.before(i);
      if (before < 0 || options.isDisabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const side = directionOf(root);
      const by = keyStep(pageKey(event, side), (options.step ?? STEP) * KEY_STEPS, side);
      if (by === undefined) return;
      event.preventDefault();
      const { both } = pairAt(i);
      if (!slide(i, clamp(ledger.amounts[before]! + by, 0, both), false)) return;
      bar.moveTo(ledger.shares, LET_GO);
      needs.onMove(true);
    },

    /** Lets go of all lines. */
    destroy(): void {
      for (const drag of drags.values()) drag.destroy();
    },
  };
}

/** Finds the line an event is on. */
const lineOf = (event: Event): HTMLElement | null =>
  (event.target as Element).closest<HTMLElement>("[data-split-handle]");

/** Tells how far a key moves a line. `side` turns the sideways arrows where the language runs from right to left. */
function keyStep(key: string, step: number, side: number): number | undefined {
  const ways: Record<string, number> = {
    ArrowRight: step * side,
    ArrowLeft: -step * side,
    ArrowUp: step,
    ArrowDown: -step,
    PageUp: step * PAGE,
    PageDown: -step * PAGE,
    Home: -Infinity,
    End: Infinity,
  };
  return ways[key];
}
