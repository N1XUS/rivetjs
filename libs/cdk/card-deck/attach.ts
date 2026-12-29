import { attachDrag, ownPart, tick } from "../gestures/index.tsx";
import { COMMIT, createFlyers, MARK, partsOf, settle } from "./flyers.ts";
import type { Flyer } from "./flyers.ts";
import { createThrows } from "./throws.ts";
import type { CardDeckController, CardDeckOptions } from "./types.ts";

/** This share of the speed per second counts as way when a card is let go. */
const CARRY = 0.18;
/** A card that was not thrown far enough goes back into its place. */
const PUT_BACK = { stiffness: 320, damping: 24 };
/** The speed a button gives to a card, in pixels per second. */
const PUSH = 600;

/** The card under a finger. */
interface Held {
  /** The element with its key and its place in the pile. */
  card: HTMLElement;
  /** Its springs, and what they move. */
  flyer: Flyer;
  /** Where it was to the side when it was caught. */
  x: number;
  /** Where it was up or down when it was caught. */
  y: number;
  /** The mark that is fully shown: `1` right, `-1` left, `0` none. */
  lit: number;
}

const controllers = new WeakMap<HTMLElement, CardDeckController>();

/** Lets the top card of a pile be thrown left or right, in the markup described in CLAUDE.md. */
export function attachCardDeck(deck: HTMLElement, options: CardDeckOptions): CardDeckController {
  const existing = controllers.get(deck);
  if (existing) return existing;
  /** Finds the card that can be thrown. */
  const top = (): HTMLElement | null => ownPart(deck, "[data-card-deck]", "[data-deck-card][data-top]");
  const flyers = createFlyers(deck, options);
  const throws = createThrows(deck, flyers, options, top);
  let held: Held | undefined;

  const drag = attachDrag(deck, {
    axis: "x",
    canStart(event) {
      const card = options.isDisabled ? null : top();
      return card !== null && (partsOf(card)?.face.contains(event.target as Node) ?? false);
    },
    onStart(event) {
      const card = top();
      const flyer = card && flyers.of(card);
      if (!flyer) return;
      held = { card, flyer, x: flyer.x.get(), y: flyer.y.get(), lit: 0 };
      // Caught in flight it keeps its turn, or it would jump to the other side.
      if (Math.abs(held.x) < 1) flyer.grip = gripAt(flyer.face, event.clientY);
      flyers.measure();
      flyer.face.setAttribute("data-swiping", "");
    },
    onMove(delta) {
      if (!held) return;
      const x = held.x + delta.x;
      held.flyer.x.set(x);
      held.flyer.y.set(held.y + delta.y * 0.6);
      const lit = Math.abs(x) > MARK ? Math.sign(x) : 0;
      if (lit === held.lit) return;
      held.lit = lit;
      if (lit && !options.isSilent) tick(12);
    },
    onEnd({ vx, vy, isCancelled }) {
      if (!held) return;
      const { card, flyer } = held;
      held = undefined;
      const way = flyer.x.get() + vx * CARRY;
      const isThrown = !isCancelled && Math.abs(way) > COMMIT && card.isConnected;
      if (isThrown) throws.fling(card, way > 0 ? "right" : "left", { vx, vy });
      else settle(flyer, PUT_BACK, vx, vy);
    },
  });

  const controller: CardDeckController = {
    press: drag.press,
    cancel: drag.cancel,
    swipe(direction) {
      const card = top();
      if (!card || options.isDisabled) return;
      drag.cancel();
      const flyer = flyers.of(card);
      if (flyer && !flyer.x.isMoving) flyer.grip = 1;
      throws.fling(card, direction, { vx: direction === "right" ? PUSH : -PUSH, vy: 0 });
    },
    destroy() {
      drag.destroy();
      throws.destroy();
      deck.querySelectorAll<HTMLElement>("[data-deck-card]").forEach(flyers.reset);
      controllers.delete(deck);
    },
  };
  controllers.set(deck, controller);
  return controller;
}

/** A card held in its lower half turns the other way, as a real one does. */
function gripAt(face: HTMLElement, y: number): 1 | -1 {
  const box = face.getBoundingClientRect();
  return y < box.top + box.height / 2 ? 1 : -1;
}
