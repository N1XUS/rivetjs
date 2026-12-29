// What both transitions share. The element keeps its one text node: it takes the final text at once, invisible while an
// `aria-hidden` stage above it draws the motion. So a screen reader and find-in-page only ever meet the final text, a live
// region speaks once, and when the motion ends the stage goes and nothing but the text is left.

export interface Stage {
  /** Layer the motion draws in. */
  readonly node: HTMLElement;
  /** Gives the element one of its own inline styles back. */
  restore(name: HeldStyle): void;
  /** Removes the layer and gives the element its own inline styles back. */
  close(): void;
}

/** The visitor asked for less motion, or the browser cannot animate: texts change at once. */
export function changesAtOnce(element: HTMLElement): boolean {
  if (typeof element.animate !== "function" || typeof matchMedia !== "function" || !element.isConnected || element.ownerDocument.hidden) return true;
  // Forced colours paint the hidden text too, which would show it twice.
  return matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(forced-colors: active)").matches;
}

export const textNodeOf = (element: HTMLElement): Text => {
  for (const child of element.childNodes) if (child.nodeType === 3) return child as Text;
  const text = element.ownerDocument.createTextNode("");
  element.prepend(text);
  return text;
};

/** The element's text (the final one, also while it moves). */
export const readText = (element: HTMLElement): string => textNodeOf(element).data;

export function writeText(element: HTMLElement, text: string): void {
  const node = textNodeOf(element);
  if (node.data !== text) node.data = text;
}

/** Laid-out width in px, a running width animation included, page transforms not. */
export const widthOf = (element: HTMLElement): number => parseFloat(getComputedStyle(element).width) || 0;

const HELD = ["display", "position", "white-space", "width", "-webkit-text-fill-color"] as const;
type HeldStyle = (typeof HELD)[number];

export function openStage(element: HTMLElement): Stage {
  const own = HELD.map((name) => element.style.getPropertyValue(name));
  const look = getComputedStyle(element);
  const node = element.ownerDocument.createElement("span");
  node.setAttribute("aria-hidden", "true");
  node.setAttribute("data-text-stage", "");
  node.style.cssText = "position:absolute;inset:0;pointer-events:none;user-select:none";
  // `currentcolor` unless the element fills its text with another colour: the colour can change while the text moves.
  const fill = look.getPropertyValue("-webkit-text-fill-color");
  node.style.setProperty("-webkit-text-fill-color", fill && fill !== look.color ? fill : "currentcolor");
  if (look.display === "inline") element.style.display = "inline-block";
  if (look.position === "static") element.style.position = "relative";
  element.style.setProperty("-webkit-text-fill-color", "transparent");
  element.append(node);
  // An empty value removes the property.
  const restore = (name: HeldStyle): void => element.style.setProperty(name, own[HELD.indexOf(name)]!);
  return {
    node,
    restore,
    close() {
      node.remove();
      HELD.forEach(restore);
      if (!element.getAttribute("style")) element.removeAttribute("style");
    },
  };
}
