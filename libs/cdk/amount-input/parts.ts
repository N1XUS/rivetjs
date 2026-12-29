/** The elements of an amount input. Any of them may be missing, so each is `null` until it is drawn. */
export interface AmountParts {
  /** The space for the number, which sinks under the mark after sending. */
  readonly value: HTMLElement | null;
  /** Holds the number and gets smaller when it does not fit. */
  readonly fit: HTMLElement | null;
  /** The number itself, one text node. */
  readonly number: HTMLElement | null;
  /** The real text field that lies over the number. */
  readonly field: HTMLInputElement | null;
  /** The line under the number, such as the balance. */
  readonly note: HTMLElement | null;
  /** The keypad with all of its keys. */
  readonly pad: HTMLElement | null;
  /** Things of the app that cannot be used while the amount is on its way. */
  readonly asides: HTMLElement[];
  /** The button that sends and then becomes the mark. */
  readonly sendButton: HTMLButtonElement | null;
  /** The boxes in the button, from the outside in: two frames that cut it to a circle, and its words. */
  readonly frames: HTMLElement[];
  /** The ring that spreads from the mark. */
  readonly halo: HTMLElement | null;
  /** The words under the amount after sending. */
  readonly result: HTMLElement | null;
  /** Shows in the result what is left of the balance. */
  readonly balanceLeft: HTMLElement | null;
  /** The button that closes the result. */
  readonly doneButton: HTMLButtonElement | null;
  /** Fills the button up until the result closes by itself. */
  readonly doneFill: HTMLElement | null;
}

/** Looks a part up each time it is read: an app may leave it out, draw it later or draw it again. */
export function createParts(root: HTMLElement): AmountParts {
  /** Finds one part by the name in its `data-amount-…` attribute. */
  const find = <T extends HTMLElement = HTMLElement>(name: string): T | null =>
    root.querySelector<T>(`[data-amount-${name}]`);
  /** Finds all elements for a selector, in the order of the page. */
  const findAll = (selector: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(selector)];
  const parts: AmountParts = {
    get value() {
      return find("value");
    },
    get fit() {
      return find("fit");
    },
    get number() {
      return find("text");
    },
    get field() {
      return find<HTMLInputElement>("field");
    },
    get note() {
      return find("note");
    },
    get pad() {
      return find("pad");
    },
    get asides() {
      return findAll("[data-amount-aside]");
    },
    get sendButton() {
      return find<HTMLButtonElement>("send");
    },
    get frames() {
      return findAll("[data-amount-cut], [data-amount-body]");
    },
    get halo() {
      return find("halo");
    },
    get result() {
      return find("result");
    },
    get balanceLeft() {
      return find("left");
    },
    get doneButton() {
      return find<HTMLButtonElement>("done");
    },
    get doneFill() {
      return find("fill");
    },
  };
  return parts;
}
