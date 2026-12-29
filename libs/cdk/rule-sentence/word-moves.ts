import { clamp } from "../gestures/index.tsx";
import { mix, move, type Flights } from "./flights.ts";
import { land } from "./landing.ts";
import type { After, Before, Seen } from "./snapshot.ts";

/** Pixels: a word that moves further, or to another line, leaves and arrives instead of crossing the others. */
const FAR = 56;
/** How words that are no longer true go away: up, before the new ones come. */
const UP = { to: { transform: "translateY(-7px)" }, duration: 110 };

/** A word that comes with a value: out of its side. */
const comeIn = (word: HTMLElement, flights: Flights): void => {
  flights.play(
    word,
    (share) => ({ opacity: clamp(share * 1.3 - 0.3, 0, 1), transform: move(-8 * (1 - share), 0) }),
    { stiffness: 300, damping: 30, delay: 80 },
  );
};

/** A slot that has lost its value: only the way to put something in is left. */
const showEmpty = (slot: HTMLElement, flights: Flights): void => {
  flights.play(
    slot,
    (share) => ({ opacity: clamp(share * 1.4, 0, 1), transform: `scale(${mix(0.6, 1, share).toFixed(4)})` }),
    { stiffness: 300, damping: 24, delay: 90 },
  );
};

/** A word that was there before the change. */
interface Known {
  /** The word as it is now. */
  word: HTMLElement;
  /** Where it is now on the screen. */
  box: DOMRect;
  /** How it was seen before. */
  was: Seen;
  /** How far the page itself has moved, in pixels. */
  shift: number;
}

/** A word that was there already: it slides on its line, or it leaves and arrives. */
const follow = ({ word, box, was, shift }: Known, flights: Flights): void => {
  const x = was.box.left - box.left;
  const y = was.box.top + shift - box.top;
  const isChanged = was.text !== word.textContent;
  if (!isChanged && Math.abs(y) < 4 && Math.abs(x) < FAR) {
    if (Math.abs(x) <= 0.5) return;
    flights.play(word, (share) => ({ transform: move(x * (1 - share), 0) }), { stiffness: 340, damping: 32 });
    return;
  }
  flights.leave(was.ghost, isChanged ? UP : { to: { transform: "none" }, duration: 90 });
  /** Where it still is at a share of the way: below, or beside when it only has another line. */
  const place = (share: number): string => (isChanged ? move(0, 8 * (1 - share)) : move(-6 * (1 - share), 0));
  flights.play(word, (share) => ({ opacity: clamp(share, 0, 1), transform: place(share) }), {
    stiffness: 420,
    damping: 36,
    delay: 120,
  });
};

/** Moves every word to its place. Tells whether the chosen option has landed in one. */
export function moveWords(before: Before, after: After, flights: Flights): boolean {
  const { chosen } = before;
  const { goal, shift } = after;
  const gone = new Map(before.words);
  let hasLanded = false;
  for (const [word, box] of after.words) {
    const key = word.getAttribute("data-rule-word")!;
    const was = gone.get(key);
    gone.delete(key);
    const isChosen = chosen !== undefined && chosen.slot === word.getAttribute("data-rule-slot");
    if (isChosen && word.textContent !== was?.text) {
      hasLanded = true;
      if (was) flights.leave(was.ghost, UP);
      if (word.hasAttribute("data-empty")) showEmpty(word, flights);
      else land({ slot: word, box, words: goal, from: chosen, shift }, flights);
    } else if (was) follow({ word, box, was, shift }, flights);
    else comeIn(word, flights);
  }
  for (const { ghost } of gone.values()) flights.leave(ghost, UP);
  return hasLanded;
}
