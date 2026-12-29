import { moveFocus } from "../gestures/index.tsx";
import { settle } from "./flyers.ts";
import type { Flyer, Flyers } from "./flyers.ts";
import type { CardDeckOptions, SwipeDirection } from "./types.ts";

/** A card that comes back to the pile. */
const COME_BACK = { stiffness: 220, damping: 26 };
const FLY = { stiffness: 90, damping: 18 };
/** A new element for a card that was thrown starts this far aside, in pixels. */
const RETURN_FROM = 360;

/** The speed of a card, in pixels per second. */
interface Speed {
  /** To the right, negative to the left. */
  vx: number;
  /** Down the page, negative for upwards. */
  vy: number;
}

/** Cards that leave the pile and come back, see `createThrows`. */
export type Throws = ReturnType<typeof createThrows>;

/** Lets cards fly out of the pile, and brings them back when the page has them again. `top` finds the card on top. */
export function createThrows(
  deck: HTMLElement,
  flyers: Flyers,
  options: CardDeckOptions,
  top: () => HTMLElement | null,
) {
  const page = deck.ownerDocument;
  /** Where thrown cards went, by their keys. */
  const thrown = new Map<string, SwipeDirection>();

  /** Lets the pile keep its height when the last card has left. */
  const keepHeight = (): void => {
    deck.style.minHeight = "";
    deck.style.minHeight = `${deck.offsetHeight}px`;
  };

  /** Hands the focus to the next card, unless the person has moved it somewhere else. */
  const passFocus = (card: HTMLElement): void => {
    const active = page.activeElement;
    if (!active || active === page.body || card.contains(active)) moveFocus(top());
  };

  /** Tells the page that a card is out of sight. One that the app has kept comes back. */
  const leave = (card: HTMLElement, flyer: Flyer, direction: SwipeDirection): void => {
    const key = card.dataset.key ?? "";
    options.onLeft(key);
    const isKept = card.isConnected && !card.hasAttribute("data-gone") && thrown.get(key) === direction;
    if (!isKept) return;
    thrown.delete(key);
    settle(flyer, COME_BACK);
  };

  /** Brings a card back that the page has again, from the side it went to. */
  const comeBack = (card: HTMLElement): void => {
    const key = card.dataset.key ?? "";
    const direction = thrown.get(key);
    if (!direction) return;
    const isSame = flyers.has(card);
    const flyer = flyers.of(card);
    if (!flyer) return;
    thrown.delete(key);
    if (!isSame) flyer.x.set(direction === "right" ? RETURN_FROM : -RETURN_FROM);
    settle(flyer, COME_BACK);
  };

  const observer = new MutationObserver(() => {
    deck.querySelectorAll<HTMLElement>("[data-deck-card]:not([data-gone])").forEach(comeBack);
  });
  observer.observe(deck, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-gone"],
  });

  return {
    /** Throws a card out of the pile, with the speed it has. */
    fling(card: HTMLElement, direction: SwipeDirection, { vx, vy }: Speed): void {
      const flyer = flyers.of(card);
      const key = card.dataset.key ?? "";
      if (!flyer) return;
      const far = flyers.measure();
      keepHeight();
      thrown.set(key, direction);
      // The app takes the card out of reach now, and the browser its focus.
      const hadFocus = card.contains(page.activeElement);
      options.onSwipe(key, direction);
      flyer.face.setAttribute("data-swiping", "");
      flyer.x.to(direction === "right" ? far : -far, {
        velocity: vx,
        ...FLY,
        onRest() {
          if (hadFocus) passFocus(card);
          leave(card, flyer, direction);
        },
      });
      flyer.y.to(flyer.y.get() + vy * 0.12, { velocity: vy, ...FLY });
    },

    /** Stops watching the page, and gives the pile its own height back. */
    destroy(): void {
      observer.disconnect();
      deck.style.minHeight = "";
    },
  };
}
