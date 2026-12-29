import { ownPart, ownParts } from "../gestures/index.tsx";

const ROOT = "[data-currency-swap]";

/** The elements around the two sides. Any of them may be missing, so each is `null` until it is drawn. */
export interface CurrencyParts {
  /** The grid with two equal rows that holds both sides. */
  readonly row: HTMLElement | null;
  /** The rate itself, one text node. */
  readonly rate: HTMLElement | null;
  /** The codes beside the rate, one for each currency. */
  readonly units: HTMLElement[];
  /** The drawing with the line of the last days. */
  readonly line: SVGSVGElement | null;
  /** The buttons that choose the currency to receive. */
  readonly picks: HTMLElement[];
}

/** Looks a part up each time it is read: an app may leave it out, draw it later or draw it again. */
export function createParts(root: HTMLElement): CurrencyParts {
  const parts: CurrencyParts = {
    get row() {
      return ownPart(root, ROOT, "[data-currency-sides]");
    },
    get rate() {
      return ownPart(root, ROOT, "[data-currency-rate]");
    },
    get units() {
      return ownParts(root, ROOT, "[data-currency-unit]");
    },
    get line() {
      return ownPart<SVGSVGElement>(root, ROOT, "[data-currency-line]");
    },
    get picks() {
      return ownParts(root, ROOT, "[data-currency-pick]");
    },
  };
  return parts;
}
