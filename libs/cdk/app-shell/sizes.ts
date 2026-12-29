import type { EdgeLimits } from "./edge.ts";
import type { PanelName } from "./fingers.ts";

/** The parts of a shell whose sizes the script has to know; the page writes them as CSS variables. */
const NAMES = { menu: "--shell-menu", aside: "--shell-aside" } as const;

/** Widths in pixels below which a panel lies over the page; the stylesheet asks its container for the same. */
export const OVER_BELOW: Record<PanelName, number> = { menu: 768, aside: 932 };

/** Reads a length of the stylesheet in pixels, also one with `calc()` in it, by laying out an element of that width. */
export function readLength(root: HTMLElement, value: string): number {
  const ruler = root.ownerDocument.createElement("i");
  ruler.style.cssText = `position:absolute;visibility:hidden;width:${value}`;
  root.append(ruler);
  const { width } = getComputedStyle(ruler);
  ruler.remove();
  return Number.parseFloat(width) || 0;
}

/** Reads the widths a panel may have. */
export function limitsOf(root: HTMLElement, panel: PanelName): EdgeLimits {
  const name = NAMES[panel];
  return {
    closed: readLength(root, `var(${name}-closed, 0px)`),
    least: readLength(root, `var(${name}-min, 176px)`),
    most: readLength(root, `var(${name}-max, 340px)`),
  };
}

/** Reads the width a panel has when it is open. */
export const widthOf = (root: HTMLElement, panel: PanelName): number =>
  readLength(root, `var(${NAMES[panel]}-width, 240px)`);

/** Reads the width a panel has by itself, before anybody pulled at it. */
export const usualWidthOf = (root: HTMLElement, panel: PanelName): number =>
  readLength(root, `var(${NAMES[panel]}-usual, 240px)`);

/** Writes the width a panel has when it is open. */
export const writeWidth = (root: HTMLElement, panel: PanelName, width: number): void =>
  root.style.setProperty(`${NAMES[panel]}-width`, `${+width.toFixed(2)}px`);
