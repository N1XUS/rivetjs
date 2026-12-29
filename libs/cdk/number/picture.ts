// Digits that roll over a text the page keeps: the element (an input, an output) has its final text from the first moment, with its
// caret, its bindings and what a screen reader hears, and a picture of it rolls above. Gone at rest.
// Spec: docs/design/specs/2026-12-24-numbers-design.md.
import { isInView, reducesMotion } from "../gestures/utils.ts";
import { rollNumber, stopNumberRoll } from "../text-transition/roll.ts";

export { isInView };

/** One number of the text, or what stands between two (`from` left out). */
export interface PicturePart {
  text: string;
  /** What it was. */
  from?: string;
  value?: number;
  /** Unknown on a page that wakes up with this change. */
  previousValue?: number;
}

interface Picture {
  readonly node: HTMLElement;
  readonly watch: MutationObserver;
  /** Own inline styles of the element, by `HIDDEN`. */
  readonly own: readonly string[];
}

const pictures = new WeakMap<HTMLElement, Picture>();
const STAGE = "[data-text-stage]";
/** Every style a text can have. They are read from the element, whatever an app has set there. */
const LOOK = /^(font|text|letter|word|line-height$|color$|direction$|unicode-bidi$|-webkit-(text|font))/;
/** The padding and the borders of a field stand between its edge and its text. */
const FRAME = /^(padding|border)-(top|right|bottom|left)(-width)?$/;
/** What makes a text seen. The caret has a colour of its own. */
const HIDDEN = {
  "-webkit-text-fill-color": "transparent",
  "-webkit-text-stroke-color": "transparent",
  "text-decoration-color": "transparent",
  "text-shadow": "none",
};
/** In a line from right to left everything but plain digits may stand in another order than it is written. */
const PLAIN = /^[\p{Nd}.,٫٬'’\u00a0\u202f]*[\p{Nd}%]$/u;

/** Whether single digits can stand where the browser puts them in the text. */
export const canRoll = (element: Element, texts: readonly string[]): boolean =>
  getComputedStyle(element).direction !== "rtl" || texts.every((text) => PLAIN.test(text));

/** How many pixels of the screen a pixel of this element is: it may stand in something that is zoomed or scaled. The element is given a width for it. */
export function pixelOf(element: HTMLElement): number {
  element.style.width = "100px";
  return element.getBoundingClientRect().width / 100 || 1;
}

/** Shows the text itself again, at once. */
export function dropPicture(element: HTMLElement): void {
  const picture = pictures.get(element);
  if (!picture) return;
  pictures.delete(element);
  picture.watch.disconnect();
  for (const part of picture.node.children) stopNumberRoll(part as HTMLElement);
  picture.node.remove();
  Object.keys(HIDDEN).forEach((name, i) => element.style.setProperty(name, picture.own[i]!));
}

/** The picture of a text that rolls right now. */
export const pictureOf = (element: HTMLElement): HTMLElement | undefined => pictures.get(element)?.node;

/** Browsers count in 64ths of a pixel and round a line up here and down in a field: without this a text can stand a whole pixel higher. */
const ROUNDED = 1 / 64;

/** Where the text of an element stands on the screen, or undefined when it has several lines. */
function textBox(element: HTMLElement): DOMRect | undefined {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  return range.getClientRects().length === 1 ? range.getBoundingClientRect() : undefined;
}

/** The side a text that is as wide as its letters stands at: the other one moves when it gets longer. */
function sideOf(element: HTMLElement, box: DOMRect, align: string): string {
  if (element.localName !== "input") {
    const around = element.parentElement!.getBoundingClientRect();
    const [left, right] = [box.left - around.left, around.right - box.right];
    if (Math.abs(left - right) > 2) return left < right ? "left" : "right";
    return "center";
  }
  return align === "center" || align === "left" || align === "right"
    ? align
    : align.includes("center")
      ? "center"
      : align === "end"
        ? "flex-end"
        : "flex-start";
}

function draw(element: HTMLElement, parts: readonly PicturePart[]): HTMLElement | undefined {
  const known = pictures.get(element);
  if (known?.node.isConnected && known.node.children.length === parts.length) return known.node;
  dropPicture(element);
  const document = element.ownerDocument;
  const isField = element.localName === "input";
  // A text that has more letters than room is scrolled, and one in several lines has no digits below each other.
  const box = isField ? element.scrollWidth <= element.clientWidth + 1 && element.getBoundingClientRect() : textBox(element);
  if (!box) return undefined;
  const style = getComputedStyle(element);
  const node = document.createElement("span");
  node.setAttribute("aria-hidden", "true");
  for (const name of style) if (LOOK.test(name) || (isField && FRAME.test(name))) node.style.setProperty(name, style.getPropertyValue(name));
  const frame = node.style.cssText;
  const base = `position:absolute;inset:0 auto auto 0;box-sizing:border-box;display:flex;align-items:center;justify-content:${sideOf(element, box, style.textAlign)};min-width:0;max-width:none;margin:0;white-space:pre;pointer-events:none;transition:none;`;
  node.style.cssText = base;
  element.after(node);
  const pixel = pixelOf(node);
  const from = node.getBoundingClientRect();
  node.style.cssText = `${frame};${base}${isField ? "border-style:solid;border-color:transparent;overflow:clip;" : ""}text-indent:0;left:${(box.left - from.left) / pixel}px;top:${(box.top - from.top) / pixel + ROUNDED}px;width:${box.width / pixel}px;height:${box.height / pixel}px`;
  if (isField && parseFloat(style.textIndent)) node.style.paddingInlineStart = `calc(${style.paddingInlineStart} + ${style.textIndent})`;
  for (const part of parts) {
    const span = document.createElement("span");
    span.style.cssText = "display:inline-block;flex:none";
    span.textContent = part.from ?? part.text;
    node.append(span);
  }
  if (!isField) {
    // Fonts share the room above and below their letters differently: the copy is put where the letters are.
    const own = textBox(node.firstElementChild as HTMLElement);
    if (own) node.style.top = `${parseFloat(node.style.top) + (box.top - own.top) / pixel}px`;
  }
  const names = Object.entries(HIDDEN);
  const picture: Picture = {
    node,
    own: names.map(([name]) => element.style.getPropertyValue(name)),
    // Once the digits rest the roll leaves plain text, and the text itself can be seen again in the same frame.
    watch: new MutationObserver(() => node.querySelector(STAGE) || dropPicture(element)),
  };
  for (const [name, value] of names) element.style.setProperty(name, value);
  picture.watch.observe(node, { childList: true, subtree: true });
  pictures.set(element, picture);
  return node;
}

/** Rolls the digits of an element to the text it already has, given in parts. */
export function rollOver(element: HTMLElement, parts: readonly PicturePart[], decimal?: string): void {
  if (
    reducesMotion() ||
    !isInView(element) ||
    !canRoll(
      element,
      parts.flatMap(({ text, from }) => (from === undefined ? [] : [text, from])),
    )
  )
    return dropPicture(element);
  const node = draw(element, parts);
  if (!node) return;
  parts.forEach(({ text, from, value, previousValue }, i) => {
    const span = node.children[i] as HTMLElement;
    if (from === undefined) span.textContent = text;
    else rollNumber(span, text, { value, previousValue, decimal, motion: "step" });
  });
  if (!node.querySelector(STAGE)) dropPicture(element);
}
