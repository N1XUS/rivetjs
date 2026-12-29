// Small helpers every gesture uses.

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** How far something follows a finger past its end: less and less, never more than `limit`. */
export const resist = (distance: number, limit: number): number => Math.sign(distance) * limit * (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1));

/** The person asked the system for less motion. */
export const reducesMotion = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A short tick in the hand, where the device has one (iOS does not offer it to pages). */
export const tick = (ms = 8): void => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Blocked before the first tap, or by a policy.
  }
};

/**
 * What an event was meant for. A press that starts a resumed page is handed on after the page has taken over its markup, and an icon the
 * finger was on may have been made anew by then: what stands there now takes its place.
 */
export const targetOf = (event: MouseEvent): Element | null => {
  const target = event.target as Element;
  return target.isConnected ? target : target.ownerDocument.elementFromPoint(event.clientX, event.clientY);
};

/**
 * Another text in an element that holds text alone, for words that change on every frame: the text node stays, so the browser measures
 * this text again and nothing around it.
 */
export const setText = (element: Element, text: string): void => {
  const node = element.firstChild;
  if (node?.nodeType === 3 && !node.nextSibling) {
    if ((node as Text).data !== text) (node as Text).data = text;
  } else if (element.textContent !== text) element.textContent = text;
};

/** `1` when text runs left to right, `-1` when it runs right to left. */
export const directionOf = (element: Element): 1 | -1 => (getComputedStyle(element).direction === "rtl" ? -1 : 1);

/** More sideways than up or down. A little generous: thumbs move in arcs. */
export const isSideways = (dx: number, dy: number): boolean => Math.abs(dx) > Math.abs(dy) * 0.8;

/** Whether somebody can see it: numbers further down the page change without a frame. */
export function isInView(element: Element): boolean {
  const at = element.getBoundingClientRect();
  const { clientWidth, clientHeight } = element.ownerDocument.documentElement;
  return at.width > 0 && at.bottom > 0 && at.right > 0 && at.top < clientHeight && at.left < clientWidth;
}

/**
 * The parts of this component, and none of another one of its kind that stands in its content (a button that opens into a card, in the
 * card of another one). `kind` is the selector of the root.
 */
export const ownParts = <T extends Element = HTMLElement>(root: Element, kind: string, part: string): T[] =>
  [...root.querySelectorAll<T>(part)].filter((element) => {
    const holder = element.parentElement!.closest(kind);
    return holder === root || !root.contains(holder);
  });

/** The first of `ownParts`. */
export const ownPart = <T extends Element = HTMLElement>(root: Element, kind: string, part: string): T | null => ownParts<T>(root, kind, part)[0] ?? null;

let copies = 0;

/**
 * A copy for the eye, while something moves. No id is in the page twice: names keep pointing at the original. Ids inside of a drawing get
 * another name instead, together with what refers to them (a gradient, a clip), because the original may be gone while the copy fades.
 */
export function cloneWithoutIds<T extends Element>(element: T): T {
  const copy = element.cloneNode(true) as T;
  copy.removeAttribute("id");
  const names = new Map<string, string>();
  for (const named of copy.querySelectorAll("[id]")) {
    if (named instanceof SVGElement && named.ownerSVGElement) names.set(named.id, (named.id = `rv-copy-${++copies}`));
    else named.removeAttribute("id");
  }
  if (names.size)
    for (const each of [copy, ...copy.querySelectorAll("*")])
      for (const { name, value } of each.attributes)
        if (value.includes("#")) {
          const next = value.replace(/#([^"')\s]+)/g, (all, id: string) => (names.has(id) ? `#${names.get(id)}` : all));
          if (next !== value) each.setAttribute(name, next);
        }
  return copy;
}
