/** The elements of a promo code. Any of them may be missing, so each is `null` until it is drawn. */
export interface PromoParts {
  /** The pill that holds the field and its buttons. */
  readonly pill: HTMLElement | null;
  /** The surface of the pill, cut while the width changes. */
  readonly skin: HTMLElement | null;
  /** The text field somebody types the code into. */
  readonly input: HTMLInputElement | null;
  /** Shows the accepted code as text in place of the field. */
  readonly acceptedCode: HTMLElement | null;
  /** Holds the buttons and travels with the end of the pill. */
  readonly end: HTMLElement | null;
  /** Asks about the code in the field. */
  readonly applyButton: HTMLElement | null;
  /** Takes the accepted code away again. */
  readonly removeButton: HTMLElement | null;
  /** The line that says why a code does not work. */
  readonly note: HTMLElement | null;
  /** The live region that speaks to screen readers. */
  readonly status: HTMLElement | null;
  /** The row in the bill for the discount. */
  readonly discount: HTMLElement | null;
  /** Names the discount in its row of the bill. */
  readonly discountName: HTMLElement | null;
  /** Shows what the code takes off in its row. */
  readonly discountAmount: HTMLElement | null;
}

/** Looks a part up each time it is read: an app may leave it out, draw it later or draw it again. */
export function createParts(root: HTMLElement): PromoParts {
  /** Finds one part by the name in its `data-promo-…` attribute. */
  const find = <T extends HTMLElement = HTMLElement>(name: string): T | null =>
    root.querySelector<T>(`[data-promo-${name}]`);
  const parts: PromoParts = {
    get pill() {
      return find("pill");
    },
    get skin() {
      return find("skin");
    },
    get input() {
      return find<HTMLInputElement>("input");
    },
    get acceptedCode() {
      return find("text");
    },
    get end() {
      return find("end");
    },
    get applyButton() {
      return find("apply");
    },
    get removeButton() {
      return find("remove");
    },
    get note() {
      return find("note");
    },
    get status() {
      return find("status");
    },
    get discount() {
      return find("discount");
    },
    get discountName() {
      return find("name");
    },
    get discountAmount() {
      return find("off");
    },
  };
  return parts;
}
