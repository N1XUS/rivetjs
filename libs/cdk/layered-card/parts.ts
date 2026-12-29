import { ownPart, ownParts } from "../gestures/index.tsx";

const KIND = "[data-layered-card]";
/** The shadow of the card has to go too when it leaves, in pixels. */
const SHADOW = 44;

/** The elements of a layered card, and the sizes that follow from them. */
export interface LayerParts {
  /** The element around everything, as high as an app likes. */
  readonly root: HTMLElement;
  /** Scrolls the card over the layer. */
  readonly view: HTMLElement;
  /** The layer that stays where it is. */
  readonly back: HTMLElement;
  /** The card that scrolls over it. */
  readonly card: HTMLElement;
  /** The row that stays in sight at the top of the card. */
  readonly title: HTMLElement | null;
  /** The ring above the edge of the card, which shows for a pull. */
  readonly ring: HTMLElement | null;
  /** The row over the top edge while the card is full. */
  readonly bar: HTMLElement | null;
  /** Finds the button in the title. The app may have rendered it again, so it is looked up when needed. */
  trigger(): HTMLElement | null;
  /** Finds the button that brings the card back: the first one outside of the bar. */
  close(): HTMLElement | undefined;
  /** Tells whether the title stays in sight when the card goes away. */
  isFold(): boolean;
  /** Reads the way of the card in the present layout. */
  measure(): LayerSizes;
}

/** How far the card can go, in pixels and at least 1. */
export interface LayerSizes {
  /** The scroll position at which the card is full. */
  full: number;
  /** How far down it goes when it is away. */
  away: number;
}

/** Collects the parts of a layered card by their attributes. */
export function createParts(root: HTMLElement): LayerParts {
  /** Finds one part by the name in its `data-layer-…` attribute. */
  const part = (name: string): HTMLElement | null => ownPart<HTMLElement>(root, KIND, `[data-layer-${name}]`);
  const view = part("view");
  const back = part("back");
  const card = part("card");
  if (!view || !back || !card) {
    throw new Error(
      "attachLayeredCard: the root needs [data-layer-view], [data-layer-back] and [data-layer-card]",
    );
  }
  const bar = part("bar");

  const parts: LayerParts = {
    root,
    view,
    back,
    card,
    title: part("title"),
    ring: part("ring"),
    bar,
    trigger: () => part("trigger"),
    close: () =>
      ownParts<HTMLElement>(root, KIND, "[data-layer-close]").find((element) => !bar?.contains(element)),
    isFold: () => root.getAttribute("data-away") === "fold",
    measure() {
      const top = card.offsetTop;
      const staysInSight = parts.isFold() ? (parts.title?.offsetHeight ?? 0) : -SHADOW;
      return {
        full: Math.max(1, top - (bar?.offsetHeight ?? 0)),
        away: Math.max(1, view.clientHeight - top - staysInSight),
      };
    },
  };
  return parts;
}
