import { clamp } from "../gestures/index.tsx";
import { mix, move, type Flights } from "./flights.ts";
import { closeList, openList } from "./list-moves.ts";
import type { RuleParts } from "./parts.ts";
import { lookAfter, lookBefore, type After, type Before, type Chosen } from "./snapshot.ts";
import { moveWords } from "./word-moves.ts";

/** The spring that gives the sentence more or less room. */
const ROOM = { stiffness: 300, damping: 32 };

/** The stage grows or shrinks to what is in it, and what stands below the words moves along. */
const moveRoom = (before: Before, after: After, flights: Flights): void => {
  const { height, rest, restBox, shift, stage } = after;
  if (Math.abs(height - before.height) > 1) {
    /** The height at a share of the way. */
    const tall = (share: number): string => `${mix(before.height, height, clamp(share, 0, 1)).toFixed(1)}px`;
    flights.play(stage, (share) => ({ height: tall(share) }), ROOM);
  }
  if (!rest || !restBox || !before.rest) return;
  const y = before.rest.top + shift - restBox.top;
  if (Math.abs(y) > 1) flights.play(rest, (share) => ({ transform: move(0, y * (1 - share)) }), ROOM);
};

/** Moves everything from where it was seen to where it is now. */
const playChange = (parts: RuleParts, stage: HTMLElement, before: Before, flights: Flights): void => {
  // Where everything belongs, without the motion that is still on it.
  flights.settle();
  const after = lookAfter(parts, stage, before);
  moveRoom(before, after, flights);
  const hasLanded = moveWords(before, after, flights);
  const isOther = after.openSlot !== before.openSlot;
  if (isOther && before.openSlot !== null) closeList(parts, before, hasLanded, flights);
  if (after.list.length) openList(parts, after, flights);
};

/** What a change is played with. */
interface UpdateSource {
  /** Finds the elements of the sentence. */
  parts: RuleParts;
  /** Everything that moves in it. */
  flights: Flights;
  /** Whether the sentence is still attached, once the change is on the page. */
  isAttached: () => boolean;
}

/** Runs a change and plays it, once the signals it wrote are on the page. */
export function playUpdate(source: UpdateSource, change: () => void, chosen: Chosen | undefined): void {
  const { flights, isAttached, parts } = source;
  if (flights.isStill()) return change();
  const before = lookBefore(parts, parts.find("stage")!, chosen);
  change();
  // The signals of an event are written when its handler is over.
  queueMicrotask(() => {
    const stage = parts.find("stage");
    if (isAttached() && stage) playChange(parts, stage, before, flights);
  });
}
