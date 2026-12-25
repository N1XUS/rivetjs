// What the height of a calendar does to the page around it, and styles that are lent to elements while something moves.

/** Its edges are to be seen. */
export const isFrame = (style: CSSStyleDeclaration): boolean =>
  !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(style.backgroundColor) ||
  style.backgroundImage !== "none" ||
  style.boxShadow !== "none" ||
  parseFloat(style.borderBottomWidth) + parseFloat(style.borderTopWidth) > 0;

/** What the height of the grids does to the page around them. */
export interface Around {
  /** What moves, and by how much for each px of height. */
  movers: Map<HTMLElement, number>;
  /** Boxes that cut what they hold, without an edge to be seen, and how much each grows for a px of height. They keep room for the tallest. */
  cutters: Map<HTMLElement, number>;
  /** A painted box changes its height along. */
  isReal: boolean;
}

const real = (): Around => ({ movers: new Map(), cutters: new Map(), isReal: true });

/**
 * Makes the grids `height` px tall, not `now`, and looks what that does to the page, up to the first box that stays as it is. Two layouts.
 * `scale`: how much larger the calendar is seen than it is laid out.
 */
export function lookAround(tables: readonly HTMLElement[], now: number, height: number, scale: number): Around {
  const isTable = (element: Element): boolean => (tables as readonly Element[]).includes(element);
  let element = tables[0]!;
  while (!element.contains(tables.at(-1)!)) element = element.parentElement!;
  const boxes: { parent: HTMLElement; isPainted: boolean; isCutter: boolean; children: HTMLElement[] }[] = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    const isPage = parent === document.body || parent === document.documentElement;
    const children = ([...parent.children] as Element[]).filter((child): child is HTMLElement => child instanceof HTMLElement);
    const isCutter = !isPage && style.overflowY !== "visible";
    boxes.push({
      parent,
      isCutter,
      isPainted: !isPage && (/absolute|fixed/.test(style.position) || isFrame(style)),
      children,
    });
    if (parent === document.body) break;
  }
  const look = (): { height: number; tops: number[] }[] =>
    boxes.map(({ parent, children }) => {
      const box = parent.getBoundingClientRect();
      return { height: box.height, tops: children.map((child) => child.getBoundingClientRect().top - box.top) };
    });
  const before = look();
  const were = tables.map((table) => table.style.cssText);
  for (const table of tables) table.style.cssText += `;flex:none;box-sizing:border-box;height:${height}px`;
  const after = look();
  tables.forEach((table, i) => (table.style.cssText = were[i]!));
  const movers: Around["movers"] = new Map();
  const cutters: Around["cutters"] = new Map();
  // What holds a grid does not move itself: a part that cuts, inside another part that moves, makes Chrome draw every frame in the main
  // thread. What it holds goes instead, as long as that is all there is to see of it.
  const add = (part: HTMLElement, rate: number): void => {
    const isHost = !isTable(part) && tables.some((table) => part.contains(table));
    const isBare =
      isHost &&
      !cutters.has(part) &&
      ![...part.childNodes].some((node) => node.nodeType === 3 && (node as Text).data.trim()) &&
      !isFrame(getComputedStyle(part)) &&
      ["::before", "::after"].every((name) => /^(none|normal)$/.test(getComputedStyle(part, name).content));
    if (isBare) for (const child of part.children) if (child instanceof HTMLElement) add(child, rate);
    if (!isBare) movers.set(part, (movers.get(part) ?? 0) + rate);
  };
  for (const [i, { parent, children, isPainted, isCutter }] of boxes.entries()) {
    children.forEach((child, k) => {
      const rate = (after[i]!.tops[k]! - before[i]!.tops[k]!) / scale / (height - now);
      // A text for screen readers only is not seen where it is.
      if (Math.abs(rate) > 0.01 && Math.max(child.offsetWidth, child.offsetHeight) > 1) add(child, rate);
    });
    const growth = after[i]!.height - before[i]!.height;
    if (Math.abs(growth) < 0.5) break;
    // A box that cuts gets more room below, which would move what holds on to its lower edge.
    const isHeld = (child: HTMLElement, k: number): boolean =>
      Math.abs(after[i]!.tops[k]! - before[i]!.tops[k]!) > 0.5 && child.offsetWidth > 1 && /absolute|fixed/.test(getComputedStyle(child).position);
    if (isPainted || (isCutter && children.some(isHeld))) return real();
    if (isCutter) cutters.set(parent, growth / scale / (height - now));
  }
  return { movers, cutters, isReal: false };
}

/** Chrome lays the page out for every frame of an element that others may be anchored to. */
export const UNANCHORED = { "anchor-name": "none" };

/** Room for `more` px of height below, without a change for anything around. */
export const roomBelow = (box: HTMLElement, more: number): Record<string, string> => {
  const { paddingBottom, marginBottom } = getComputedStyle(box);
  return { "padding-bottom": `${parseFloat(paddingBottom) + more}px`, "margin-bottom": `${parseFloat(marginBottom) - more}px` };
};

/** Inline styles for as long as something moves. */
export function lender(): {
  lend(element: HTMLElement, styles: Readonly<Record<string, string>>): void;
  own(element: HTMLElement): ReadonlyMap<string, string> | undefined;
  giveBack(): void;
} {
  let own = new Map<HTMLElement, Map<string, string>>();
  return {
    lend(element, styles) {
      let before = own.get(element);
      if (!before) own.set(element, (before = new Map()));
      for (const [name, value] of Object.entries(styles)) {
        if (!before.has(name)) before.set(name, element.style.getPropertyValue(name));
        element.style.setProperty(name, value);
      }
    },
    own: (element) => own.get(element),
    giveBack() {
      for (const [element, styles] of own) {
        for (const [name, value] of styles) element.style.setProperty(name, value);
        if (!element.getAttribute("style")) element.removeAttribute("style");
      }
      own = new Map();
    },
  };
}
