// What every motion of a modal layer needs: lengths of a page under `zoom`, the dimmed page as a layer of its own, and whether the app has a
// motion of its own. Used by `./motion.ts` (dialogs) and `../lightbox/motion.ts` (pictures).
import type { Borrowed } from "../panel-motion/layers.ts";

/** Paints nothing. The last number is the opacity only when there are four: `rgb(0, 0, 0)` is black. */
export const isClear = (color: string): boolean => color === "transparent" || /^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(color);

/** A length in whole layout units (1/64 px): a dialog a hair too narrow would break its last word into a new line. */
export const exact = (value: number): string => `${Math.round(value * 64) / 64}px`;

/** How many pixels of the window one pixel of an element is: `zoom` and scaled parents. */
export function scaleOf(element: Element): number {
  const style = getComputedStyle(element);
  const extra = style.boxSizing === "border-box" ? [] : [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth];
  const scale = element.getBoundingClientRect().width / [style.width, ...extra].reduce((sum, length) => sum + parseFloat(length), 0);
  return !Number.isFinite(scale) || !scale || Math.abs(scale - 1) < 0.001 ? 1 : scale;
}

/**
 * Styles of a part while something moves, given back with `own`. Long names only: a short one says nothing when just one of its sides was
 * set. Important, or an important style of the app would win; not for what is animated, which would win over the animation as well.
 */
export function wear(own: Borrowed, element: HTMLElement, styles: Record<string, string>): void {
  own.take(element, Object.keys(styles));
  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value, "important");
}

const PAINT = ["color", "image", "size", "position", "repeat", "origin", "clip", "attachment"].map((name) => `background-${name}`);
const FILTERS = ["backdrop-filter", "-webkit-backdrop-filter"];
const PLACE = ["position", "left", "top", "margin-left", "margin-top", "z-index", "border-radius"];

/**
 * The dimmed page as a layer behind the overlay: opacity on the overlay would dim what it holds as well. Reads now; `put` places it and
 * takes the paint from the overlay (given back with `own`). `undefined`: the overlay paints nothing.
 */
export function pageLayer(overlay: HTMLElement, scale: number, own: Borrowed): { layer: HTMLElement; put(): void } | undefined {
  const style = getComputedStyle(overlay);
  const filter = FILTERS.map((name) => style.getPropertyValue(name)).find((given) => given && given !== "none");
  if (!filter && style.backgroundImage === "none" && isClear(style.backgroundColor)) return undefined;
  const layer = overlay.ownerDocument.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("data-dialog-page", "");
  layer.style.pointerEvents = "none";
  for (const name of [...PLACE, ...PAINT, ...FILTERS]) layer.style.setProperty(name, style.getPropertyValue(name));
  const { width, height } = overlay.getBoundingClientRect();
  Object.assign(layer.style, { boxSizing: "border-box", width: exact(width / scale), height: exact(height / scale) });
  return {
    layer,
    put() {
      overlay.before(layer);
      const clear = (): void =>
        wear(own, overlay, { "background-color": "transparent", "background-image": "none", "backdrop-filter": "none", "-webkit-backdrop-filter": "none" });
      clear();
      // The overlay writes its own styles again when it begins to close: a background the app gave it inline would be back.
      queueMicrotask(() => {
        if (layer.isConnected) clear();
      });
    },
  };
}

/** The app has an animation of its own on one of the parts: a CSS animation, a transition, or the motion token. */
export function hasOwnMotion(overlay: HTMLElement, modal: HTMLElement, panel: HTMLElement, attribute: string): boolean {
  // It begins with this attribute, whose binding may be written after this.
  for (const element of [overlay, modal]) element.setAttribute(attribute, "true");
  return [overlay, modal, panel].some((element) => {
    const style = getComputedStyle(element);
    const moves = /all|opacity|transform|translate|scale|rotate/.test(style.transitionProperty) && /[1-9]/.test(style.transitionDuration);
    return moves || element.getAnimations().some((animation) => "animationName" in animation) || !!style.getPropertyValue("--rv-motion-spring").trim();
  });
}
