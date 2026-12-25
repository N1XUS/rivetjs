// How a box is painted, read from the element: whatever an app has made of its indicator and its list.
import type { Look } from "./window.ts";

export const isClear = (colour: string): boolean => colour === "transparent" || (/^rgba|\//.test(colour) && /[,/]\s*0(\.0*)?%?\)$/.test(colour));
/** How much a pressed button is scaled, `1` at rest. `undefined`: it is moved or turned, that is more than a press. */
export function pressOf({ transform, scale, rotate, translate }: CSSStyleDeclaration): number | undefined {
  if ((rotate ?? "none") !== "none" || !/^(none|0px)( 0px)*$/.test(translate ?? "none")) return undefined;
  const own = parseFloat((scale ?? "none") === "none" ? "1" : scale);
  if (transform === "none") return own;
  const [, a, b, c, d, x, y] = /^matrix\(([^,]+),([^,]+),([^,]+),([^,]+),([^,]+),([^,]+)\)$/.exec(transform)?.map(Number) ?? [];
  return a && a === d && !b && !c && !x && !y ? a * own : undefined;
}
const isSolid = (colour: string): boolean => !isClear(colour) && !/^rgba|\//.test(colour);

/** Screen pixels per pixel of the element: `zoom`, a scaled parent. */
export function scaleOf(element: HTMLElement): number {
  const { width, height } = element.getBoundingClientRect();
  const isWide = width >= height;
  const rough = isWide ? width / element.offsetWidth : height / element.offsetHeight;
  if (!Number.isFinite(rough) || !rough || Math.abs(rough - 1) < 0.01) return 1;
  // `offsetWidth` is rounded.
  const style = getComputedStyle(element);
  const sides = isWide
    ? ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"]
    : ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"];
  const own = parseFloat(isWide ? style.width : style.height);
  const all = style.boxSizing === "border-box" ? own : sides.reduce((sum, side) => sum + parseFloat(style[side as "paddingLeft"]), own);
  const exact = (isWide ? width : height) / all;
  return Math.abs(exact / rough - 1) < 0.05 ? exact : rough;
}

/** The colour of the mark with everything that shines through it. `undefined`: that is a picture, no colour. */
function through(colour: string, list: HTMLElement): string | undefined {
  const layers = [colour];
  for (let element: HTMLElement | null = list; element && !isSolid(layers.at(-1)!); element = element.parentElement) {
    const style = getComputedStyle(element);
    if (style.backgroundImage !== "none") return undefined;
    if (!isClear(style.backgroundColor)) layers.push(style.backgroundColor);
  }
  const last = isSolid(layers.at(-1)!) ? layers.pop()! : "Canvas";
  return [...layers.map((layer) => `linear-gradient(${layer}, ${layer})`), last].join(", ");
}

type Corner = readonly [x: number, y: number];
/** From the top left one, as the clock goes. */
export type Corners = readonly [Corner, Corner, Corner, Corner];

/** Corners as they are drawn: `50%` and `9999px` depend on the size of the box. */
export function cornersOf(style: CSSStyleDeclaration, width: number, height: number): Corners {
  const corners = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map((corner) => {
    const [x = "0", y = x] = corner.split(" ");
    const px = (value: string, size: number): number => (value.endsWith("%") ? (parseFloat(value) * size) / 100 : parseFloat(value)) || 0;
    return [px(x, width), px(y, height)] as const;
  }) as unknown as Corners;
  const [a, b, c, d] = corners;
  const fit = Math.min(1, width / (a[0] + b[0]), width / (d[0] + c[0]), height / (a[1] + d[1]), height / (b[1] + c[1]));
  return corners.map(([x, y]) => [x * fit, y * fit]) as unknown as Corners;
}

/** As `border-radius` wants them. */
export function radiusOf(corners: Corners): string {
  const line = (i: 0 | 1): string => corners.map((corner) => `${corner[i]}px`).join(" ");
  return `${line(0)} / ${line(1)}`;
}

/** The same frame on every side, or none. `null`: something else. */
function frameOf(style: CSSStyleDeclaration): Look["frame"] | null {
  const widths = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth];
  if (widths.every((width) => !parseFloat(width))) return undefined;
  const colours = [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor];
  const kinds = [style.borderTopStyle, style.borderRightStyle, style.borderBottomStyle, style.borderLeftStyle];
  if (new Set(widths).size > 1 || new Set(colours).size > 1 || kinds.some((kind) => kind !== "solid")) return null;
  const colour = colours[0]!;
  const opacity = isSolid(colour) ? "1" : (/[,/]\s*([\d.]+%?)\)$/.exec(colour)?.[1] ?? "1");
  const solid = colour.replace(/^rgba\((.*),[^,]*\)$/, "rgb($1)").replace(/\s*\/[^/)]*\)$/, ")");
  return { border: `${widths[0]} solid ${solid}`, opacity };
}

/**
 * The look of a flat box: one colour, one frame, round corners. `undefined`: there is more to it (a picture, a shadow, a filter), so only the
 * element itself looks like it. `list`: what lies under the box and has to be painted with it. `isButton`: its ring of the focus and
 * that it is a little smaller while it is pressed do not count.
 */
export function lookOf(element: HTMLElement, list?: HTMLElement, isButton?: boolean): Look | undefined {
  const style = getComputedStyle(element);
  const isRinged = isButton && element.matches(':focus-visible, [data-focus-visible="true"]');
  const isFlat =
    style.backgroundImage === "none" &&
    (isRinged || style.boxShadow === "none") &&
    style.filter === "none" &&
    (style.backdropFilter ?? "none") === "none" &&
    (isRinged || style.outlineStyle === "none" || !parseFloat(style.outlineWidth)) &&
    style.opacity === "1" &&
    (isButton ? pressOf(style) !== undefined : style.transform === "none") &&
    (style.clipPath ?? "none") === "none" &&
    (style.maskImage ?? "none") === "none";
  const frame = isFlat ? frameOf(style) : null;
  if (frame === null) return undefined;
  const background = list ? through(style.backgroundColor, list) : style.backgroundColor;
  if (!background) return undefined;
  return { background, radius: radiusOf(cornersOf(style, element.offsetWidth, element.offsetHeight)), frame };
}
