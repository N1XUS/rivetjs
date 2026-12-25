// Inline styles for the time of a movement. What stood there before comes back.

export interface Loan {
  lend(element: HTMLElement, styles: Record<string, string>): void;
  /** One element, or everything. */
  giveBack(element?: HTMLElement): void;
}

export function loan(): Loan {
  const own = new Map<HTMLElement, Map<string, string>>();
  return {
    lend(element, styles) {
      let before = own.get(element);
      if (!before) own.set(element, (before = new Map()));
      for (const [name, value] of Object.entries(styles)) {
        if (!before.has(name)) before.set(name, element.style.getPropertyValue(name));
        element.style.setProperty(name, value);
      }
    },
    giveBack(only) {
      for (const element of only ? [only] : [...own.keys()]) {
        for (const [name, value] of own.get(element) ?? []) element.style.setProperty(name, value);
        own.delete(element);
        if (!element.getAttribute("style")) element.removeAttribute("style");
      }
    },
  };
}
