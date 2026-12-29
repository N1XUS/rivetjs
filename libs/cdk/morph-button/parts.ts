import { ownPart } from "../gestures/index.tsx";
import type { MorphButtonStatus } from "./types.ts";

export const KIND = "[data-morph-button]";

/** The elements of a morph button, found once when it is attached. Those of a button in its card are not among them. */
export interface MorphParts {
  /** The element around everything, with the status on it. */
  readonly root: HTMLElement;
  /** The real button that is pressed. */
  readonly button: HTMLElement;
  /** Holds the shape and moves with a finger. */
  readonly place: HTMLElement;
  /** The solid surface that changes its size. */
  readonly shape: HTMLElement;
  /** What the button turns into at the end. */
  readonly card: HTMLElement;
  /** Holds the one word that is shown. */
  readonly words: HTMLElement;
  /** The picture that goes along into the card. */
  readonly photo: HTMLElement | null;
  /** The round part that covers the closed bar. */
  readonly disc: HTMLElement | null;
  /** Our check in the disc, which is drawn. Another icon comes in with its disc. */
  readonly check: SVGPathElement | null;
  /** The bar that shows how much is done. */
  readonly bar: HTMLElement | null;
  /** The filled part of the bar. */
  readonly fill: HTMLElement | null;
  /** How much is done, as text. */
  readonly amount: HTMLElement | null;
  /** The icon of the button in front of its label. */
  readonly icon: HTMLElement | null;
  /** The icon in front of the word after a failure. */
  readonly retry: HTMLElement | null;
  /** Why it failed, next to the button. */
  readonly error: HTMLElement | null;
  /** The line that is a loader and then a check. */
  readonly loader: SVGElement | null;
  /** An icon of the app, in place of a loader that only waits. */
  readonly done: HTMLElement | null;
  /** Tells whether it closes over a bar; otherwise only the word changes. */
  isBar(): boolean;
  /** Tells whether the line of the loader becomes the check. */
  isLineDrawn(): boolean;
  /** Finds a label with elements in it, which cannot change letter by letter: it goes and comes as it is. */
  richLabel(): HTMLElement | null;
  /** Reads the word the shape shows in a status, empty for none. */
  wordOf(status: MorphButtonStatus): string;
}

/** Collects the parts of a morph button by their attributes. */
export function createParts(root: HTMLElement): MorphParts {
  /** Finds one part by the name in its `data-morph-…` attribute. */
  const find = <T extends Element = HTMLElement>(name: string): T | null =>
    ownPart<T>(root, KIND, `[data-morph-${name}]`);
  const mark = find<SVGElement>("check");
  const loader = find<SVGElement>("loader");

  const parts: MorphParts = {
    root,
    button: find("press")!,
    place: find("place")!,
    shape: find("shape")!,
    card: find("card")!,
    words: find("words")!,
    photo: find("photo"),
    disc: find("disc"),
    check: (mark?.matches("path") ? mark : (mark?.querySelector("path") ?? null)) as SVGPathElement | null,
    bar: find("bar"),
    fill: find("fill"),
    amount: find("amount"),
    icon: find("icon"),
    retry: find("retry"),
    error: find("error"),
    loader,
    done: find("done"),
    isBar: () => root.dataset.look === "bar",
    isLineDrawn: () => loader?.getAttribute("data-morph-loader") !== "wait",
    richLabel() {
      const label = find("label");
      return label?.firstElementChild ? label : null;
    },
    wordOf(status) {
      const hasNoWord =
        status === "card" ||
        (status === "done" && parts.isBar()) ||
        (status === "idle" && parts.richLabel() !== null);
      if (hasNoWord) return "";
      const source = status === "idle" ? find("label") : find(`size="${status}"`);
      return (source?.textContent ?? "").trim();
    },
  };
  return parts;
}
