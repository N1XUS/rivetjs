// A pile of cards. The page renders it and says what has happened by attribute; this moves the cards:
//   [data-card-deck] > … [data-deck-card][data-key] > [data-deck-face] with [data-deck-mark="left" | "right"]
// - `data-top` on the card that can be thrown.
// - `data-gone="left" | "right"` on a card that was thrown. It stays on the page until `onLeft`.
// - A thrown card that loses `data-gone`, or is rendered again without it, comes back from the side it went to.
import { attachDrag, clamp, moveFocus, springValue, tick, type Gesture, type SpringValue } from "../gestures/index.tsx";

/** Sides of the screen, the same in right to left pages. */
export type SwipeDirection = "left" | "right";

export interface CardDeckOptions {
  isDisabled?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /** The card is thrown. Put `data-gone` on it and `data-top` on the next one. */
  onSwipe: (key: string, direction: SwipeDirection) => void;
  /** The thrown card is out of sight: take it off the page. */
  onLeft: (key: string) => void;
}

export interface CardDeckController extends Gesture {
  /** Throws the top card, as a button does. */
  swipe(direction: SwipeDirection): void;
}

interface Flyer {
  face: HTMLElement;
  x: SpringValue;
  y: SpringValue;
  /** `1` held in the upper half, `-1` in the lower one: it turns the other way. */
  grip: 1 | -1;
}

/** Further than this, with a share of the speed added, and the card goes. */
const COMMIT = 120;
const CARRY = 0.18;
/** The marks are fully shown here. */
const MARK = 90;
/** Degrees per pixel. */
const TURN = 0.06;
const FARTHEST = 460;

const controllers = new WeakMap<HTMLElement, CardDeckController>();

export function attachCardDeck(deck: HTMLElement, options: CardDeckOptions): CardDeckController {
  const existing = controllers.get(deck);
  if (existing) return existing;
  const flyers = new WeakMap<HTMLElement, Flyer>();
  /** Where thrown cards went. */
  const thrown = new Map<string, SwipeDirection>();
  let far = FARTHEST;

  const top = (): HTMLElement | null => deck.querySelector<HTMLElement>("[data-deck-card][data-top]");
  const flyerOf = (card: HTMLElement): Flyer | undefined => {
    const known = flyers.get(card);
    if (known) return known;
    const face = card.querySelector<HTMLElement>("[data-deck-face]");
    if (!face) return undefined;
    const marks = [...face.querySelectorAll<HTMLElement>("[data-deck-mark]")].map((mark) => [mark, mark.dataset.deckMark === "right" ? 1 : -1] as const);
    const flyer: Flyer = {
      face,
      grip: 1,
      x: springValue(0, {
        pose: (x) => [
          [
            face,
            {
              transform: `translate3d(${x.toFixed(2)}px, 0, 0) rotate(${(x * TURN * flyer.grip).toFixed(3)}deg)`,
              opacity: clamp((far - Math.abs(x)) / (far * 0.35), 0, 1),
            },
          ],
          ...marks.map(([mark, side]) => [mark, { opacity: clamp((x * side) / MARK, 0, 1) }] as const),
        ],
      }),
      y: springValue(0, { pose: (y) => [[face, { translate: `0 ${y.toFixed(2)}px` }]] }),
    };
    flyers.set(card, flyer);
    return flyer;
  };
  const settle = (flyer: Flyer, stiffness: number, damping: number, vx?: number, vy?: number): void => {
    flyer.face.setAttribute("data-swiping", "");
    flyer.x.to(0, { velocity: vx, stiffness, damping, onRest: () => flyer.face.removeAttribute("data-swiping") });
    flyer.y.to(0, { velocity: vy, stiffness, damping });
  };

  const fling = (card: HTMLElement, direction: SwipeDirection, vx: number, vy: number): void => {
    const flyer = flyerOf(card);
    const key = card.dataset.key ?? "";
    if (!flyer) return;
    const side = direction === "right" ? 1 : -1;
    far = Math.max(FARTHEST, deck.clientWidth);
    // The pile keeps its height when the last card has left.
    deck.style.minHeight = "";
    deck.style.minHeight = `${deck.offsetHeight}px`;
    thrown.set(key, direction);
    // The app takes the card out of reach now, and the browser its focus.
    const hadFocus = card.contains(deck.ownerDocument.activeElement);
    options.onSwipe(key, direction);
    flyer.face.setAttribute("data-swiping", "");
    flyer.x.to(side * far, {
      velocity: vx,
      stiffness: 90,
      damping: 18,
      onRest() {
        const active = deck.ownerDocument.activeElement;
        if (hadFocus && (!active || active === deck.ownerDocument.body || card.contains(active))) moveFocus(top());
        options.onLeft(key);
        // The app kept it.
        if (!card.isConnected || card.hasAttribute("data-gone") || thrown.get(key) !== direction) return;
        thrown.delete(key);
        settle(flyer, 220, 26);
      },
    });
    flyer.y.to(flyer.y.get() + vy * 0.12, { velocity: vy, stiffness: 90, damping: 18 });
  };

  /** What the page says now: cards that were thrown and are back. */
  const observer = new MutationObserver(() => {
    for (const card of deck.querySelectorAll<HTMLElement>("[data-deck-card]:not([data-gone])")) {
      const key = card.dataset.key ?? "";
      const direction = thrown.get(key);
      if (!direction) continue;
      const isSame = flyers.has(card);
      const flyer = flyerOf(card);
      if (!flyer) continue;
      thrown.delete(key);
      if (!isSame) flyer.x.set((direction === "right" ? 1 : -1) * 360);
      settle(flyer, 220, 26);
    }
  });
  observer.observe(deck, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-gone"] });

  let held: { card: HTMLElement; flyer: Flyer; x: number; y: number; lit: number } | undefined;
  const drag = attachDrag(deck, {
    axis: "x",
    canStart: (event) => !options.isDisabled && event.target instanceof Element && !!event.target.closest("[data-deck-card][data-top] [data-deck-face]"),
    onStart(event) {
      const card = top();
      const flyer = card && flyerOf(card);
      if (!flyer) return;
      held = { card, flyer, x: flyer.x.get(), y: flyer.y.get(), lit: 0 };
      // Caught in flight it keeps its turn, or it would jump to the other side.
      if (Math.abs(held.x) < 1) {
        const box = flyer.face.getBoundingClientRect();
        flyer.grip = event.clientY < box.top + box.height / 2 ? 1 : -1;
      }
      far = Math.max(FARTHEST, deck.clientWidth);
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
    onEnd(end) {
      if (!held) return;
      const { card, flyer } = held;
      held = undefined;
      const way = flyer.x.get() + end.vx * CARRY;
      if (!end.isCancelled && Math.abs(way) > COMMIT && card.isConnected) return fling(card, way > 0 ? "right" : "left", end.vx, end.vy);
      settle(flyer, 320, 24, end.vx, end.vy);
    },
  });

  const self: CardDeckController = {
    press: drag.press,
    cancel: drag.cancel,
    swipe(direction) {
      const card = top();
      if (!card || options.isDisabled) return;
      drag.cancel();
      const flyer = flyerOf(card);
      if (flyer && !flyer.x.isMoving) flyer.grip = 1;
      fling(card, direction, direction === "right" ? 600 : -600, 0);
    },
    destroy() {
      drag.destroy();
      observer.disconnect();
      deck.style.minHeight = "";
      for (const card of deck.querySelectorAll<HTMLElement>("[data-deck-card]")) {
        const flyer = flyers.get(card);
        flyer?.x.set(0);
        flyer?.y.set(0);
        flyer?.face.removeAttribute("data-swiping");
      }
      controllers.delete(deck);
    },
  };
  controllers.set(deck, self);
  return self;
}
