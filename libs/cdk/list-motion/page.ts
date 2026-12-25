// What the motions of lists read from the page. Nothing here knows a size, a font or a colour of our own styles: everything is read from the
// elements at the moment of a change, and again at the next one.

export type Key = string | number;
/** Rows in their order, seen or not. Only `key` is read. */
export type RowOrder = Iterable<{ readonly key: Key }>;

export interface RowsChange {
  /** The element the rows are in: the `<tbody>`, the list. A row says its key with `data-key` (or `data-rv-view`). */
  rows: HTMLElement;
  /** All rows before the change, also the ones that have no element. Left out: the rows that are in the page. */
  from?: RowOrder;
  /** All rows after it. The same object as `from`: only the window of a virtualized list has moved. */
  to?: RowOrder;
  /** Rows take their places at once: somebody has dropped them there. */
  isQuick?: boolean;
}

export interface Band {
  top: number;
  bottom: number;
}

export interface Box extends Band {
  left: number;
  right: number;
  width: number;
  height: number;
}

let scale = 1;
/**
 * From here on everything is measured in the pixels `element` is styled in. Under a CSS `zoom` or in a scaled box they are not those of the
 * window, and a transform is written in the former.
 */
export function measureIn(element: HTMLElement): void {
  const { width, height } = element.getBoundingClientRect();
  const { offsetWidth, offsetHeight } = element;
  const [seen, own] = width > height ? [width, offsetWidth] : [height, offsetHeight];
  const zoom = (element as { currentCSSZoom?: number }).currentCSSZoom ?? 1;
  const ratio = seen && own ? seen / own : 1;
  // `offsetWidth` is rounded.
  scale = [1, zoom].find((value) => Math.abs(seen / value - own) <= 1) ?? ratio;
}
export const windowScale = (): number => scale;
export const windowHeight = (): number => innerHeight / scale;

export function rectOf(element: Element | Range): Box {
  const { top, bottom, left, right, width, height } = element.getBoundingClientRect();
  return { top: top / scale, bottom: bottom / scale, left: left / scale, right: right / scale, width: width / scale, height: height / scale };
}

/** Where the rows begin, also when the list scrolls itself. */
export const originOf = (rows: HTMLElement): number => rectOf(rows).top - rows.scrollTop;

let count = 0;
const names = new WeakMap<Element, string>();
/** The key of a row; an element without one is known by itself. */
export function keyOf(element: HTMLElement): string {
  const key = element.dataset.key ?? element.dataset.rvView;
  if (key !== undefined) return key;
  let name = names.get(element);
  if (!name) names.set(element, (name = `\u0000${count++}`));
  return name;
}
export const isLoose = (key: string): boolean => key.charCodeAt(0) === 0;

/** A section of a list, or a wrapper without a box of its own. */
const isGroup = (element: HTMLElement): boolean => /^(row)?group$/.test(element.getAttribute("role") ?? "") || element.style.display === "contents";

/** The rows in the order of the page, those in sections too. */
export function rowsIn(rows: HTMLElement): HTMLElement[] {
  const all = ([...rows.children] as HTMLElement[]).filter((element) => !element.hasAttribute("data-rv-spacer") && !element.hidden);
  return rows.localName !== "tbody" && all.some(isGroup) ? all.flatMap((element) => (isGroup(element) ? rowsIn(element) : element)) : all;
}

/** Still a row of its list. After the first click of a page the framework only hides the row under the pointer, and takes it out a frame later. */
export const isThere = (row: HTMLElement): boolean => row.isConnected && !row.hidden;

/** What of `element` can be seen: every box around it that cuts, itself included, and the window. From the top of the window. */
export function bandOf(element: HTMLElement | null): Band & { scroller: HTMLElement | null } {
  let top = 0;
  let bottom = windowHeight();
  let scroller: HTMLElement | null = null;
  for (let box = element; box && box !== document.body && box !== document.documentElement; box = box.parentElement) {
    const { overflowY, position } = getComputedStyle(box);
    if (overflowY !== "visible") {
      const rect = rectOf(box);
      top = Math.max(top, rect.top);
      bottom = Math.min(bottom, rect.bottom);
      if (overflowY !== "clip" && overflowY !== "hidden") scroller ??= box;
    }
    if (position === "fixed") break;
  }
  return { top, bottom, scroller };
}

export const touches = (band: Band, y: number, h: number): boolean => y < band.bottom - 0.5 && y + h > band.top + 0.5;

const DRAWN = /^(img|svg|canvas|video|input|button|select|textarea|progress|meter)$/;
/** From the upper or the lower edge of a row to the first thing that is written or drawn in it: the smaller of the two. */
export function insetOf(row: HTMLElement): number {
  const { top, bottom } = rectOf(row);
  let inset = (bottom - top) / 2;
  const range = document.createRange();
  const walker = document.createTreeWalker(row, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node instanceof Element) {
      if (!DRAWN.test(node.localName)) continue;
      range.selectNode(node);
    } else {
      // Words for a screen reader only lie somewhere in a box of one pixel.
      if (!node.nodeValue!.trim() || node.parentElement!.offsetWidth === 1) continue;
      range.selectNodeContents(node);
    }
    const rect = rectOf(range);
    if (rect.height) inset = Math.min(inset, rect.top - top, bottom - rect.bottom);
  }
  return Math.max(0, inset);
}

/** Not a server, and not a test with a made up document. */
export const isBrowser = (): boolean => typeof document !== "undefined" && typeof addEventListener === "function";

let lastInput = -Infinity;
let isListening = false;
/** One set of listeners for all lists of the page. */
export function listen(): void {
  if (isListening || !isBrowser()) return;
  isListening = true;
  // The press that loaded this module is over already.
  if (navigator.userActivation?.isActive) lastInput = performance.now();
  for (const type of ["click", "keydown", "input", "change", "drop"])
    addEventListener(type, () => (lastInput = performance.now()), { capture: true, passive: true });
}
/** Somebody pressed something: its event is on its way through the page, or just was (updates may come a task later). */
export const isAsked = (): boolean => globalThis.event instanceof UIEvent || performance.now() - lastInput < 100;
/** The change comes with the drop of something that was dragged. */
export const isDropped = (): boolean => globalThis.event?.type === "drop";
/** Somebody is writing into a field: the next letter comes soon. */
export const isTyping = (): boolean =>
  document.activeElement instanceof HTMLTextAreaElement ||
  (document.activeElement instanceof HTMLInputElement && !/^(button|checkbox|radio|submit|reset|range|file|color|image)$/.test(document.activeElement.type));

/** Changes nobody asked for move only when they are at least this far apart, or a list with live data would never rest. */
const CALM = 1500;
/** Whether a change may move at all: `before` asks once per change. */
export function calmer(): (isAsked: boolean) => boolean {
  let lastUnasked = -Infinity;
  return (isAsked) => {
    if (isAsked) return true;
    const time = performance.now();
    const isCalm = time - lastUnasked >= CALM;
    lastUnasked = time;
    return isCalm;
  };
}

export const isOpaque = (colour: string): boolean => colour !== "transparent" && !/^rgba\(|\/ /.test(colour);

/** The colour behind an element: what flies over others hides them, also when it lets light through itself. */
export function groundOf(element: HTMLElement): string {
  for (let box: HTMLElement | null = element; box; box = box.parentElement) {
    const { backgroundColor } = getComputedStyle(box);
    if (isOpaque(backgroundColor)) return backgroundColor;
  }
  return "Canvas";
}

/** Styles of a box of our own. No rule of the page may change them, not even an important one. */
export function dress(element: HTMLElement, styles: Readonly<Record<string, string | undefined>>): void {
  for (const [name, value] of Object.entries(styles))
    if (value !== undefined)
      element.style.setProperty(
        name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
        value,
        "important",
      );
}

export type SetStyle = (element: HTMLElement, name: string, value: string) => void;
/** Inline styles that are given back. */
export function stylist(undo: (() => void)[]): SetStyle {
  const bare = new Set<HTMLElement>();
  return (element, name, value) => {
    if (!element.hasAttribute("style")) bare.add(element);
    const own = element.style.getPropertyValue(name);
    const priority = element.style.getPropertyPriority(name);
    element.style.setProperty(name, value, "important");
    undo.push(() => {
      if (own) element.style.setProperty(name, own, priority);
      else element.style.removeProperty(name);
      // Asked as text: Chrome does not remove an attribute it has not written yet.
      if (bare.has(element) && !element.getAttribute("style")) element.removeAttribute("style");
    });
  };
}

/** Something lies behind the content of `host`, and in front of everything around it. */
export function makeRoom(host: HTMLElement, style: SetStyle): void {
  if (getComputedStyle(host).position === "static") style(host, "position", "relative");
  style(host, "isolation", "isolate");
}

/** Everything that was asked for while this change came: its listeners, its boxes, its styles. */
export const undoAll = (undo: (() => void)[]): void => {
  for (const fn of undo.reverse()) fn();
};

/**
 * Calls `finish` when the window gets another width: rows have other places then. Another height alone (the address bar or the keyboard of
 * a phone, on every first letter of a filter) changes nothing about them.
 */
export function onNewWidth(finish: () => void): () => void {
  const width = innerWidth;
  const check = (): void => {
    if (innerWidth !== width) finish();
  };
  addEventListener("resize", check);
  return () => removeEventListener("resize", check);
}

/** A shorter list may let its popover go to the other side of the field: on the way there the rows would cross the field. */
export function onOtherSide(rows: HTMLElement, finish: () => void): (() => void) | undefined {
  const popover = rows.closest("[data-placement]");
  if (!popover) return;
  const side = popover.getAttribute("data-placement");
  // Every measuring writes it again.
  const observer = new MutationObserver(() => {
    if (popover.getAttribute("data-placement") !== side) finish();
  });
  observer.observe(popover, { attributeFilter: ["data-placement"] });
  return () => observer.disconnect();
}
