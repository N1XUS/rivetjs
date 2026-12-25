// Reads a scene that is laid out: its box and the boxes of what is in it. Only called when a change starts, never per frame.

/** One occurrence of an item, in one scene. Places are relative to the box around it. */
export interface Copy {
  /** The name shared between scenes; the element itself when it has none. */
  key: string | HTMLElement;
  element: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  /** Has a background of its own that changes shape. Its items are `children`. */
  isBox: boolean;
  color: string;
  /** Its words begin at the right. */
  isRtl: boolean;
  /** Two copies that show the same have the same signature. */
  signature: string;
  /** Covers its whole box. */
  isPicture: boolean;
  children: Copy[];
}

/** The box of a scene, relative to the root. */
export interface Shape {
  scene: HTMLElement;
  part: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  color: string;
  shadow: string;
  items: Copy[];
}

export interface Place {
  x: number;
  y: number;
  /** An ancestor may be scaled: a page that is swiped back, a pressed pill. */
  scale: number;
}

const ITEM = "[data-scene-item]";

export const placeOf = (element: HTMLElement): Place => {
  const rect = element.getBoundingClientRect();
  // `offsetWidth` is rounded: a difference below a pixel is no scale, and would make a line of text wrap.
  const isScaled = element.offsetWidth > 0 && Math.abs(rect.width - element.offsetWidth) >= 1;
  return { x: rect.left, y: rect.top, scale: isScaled ? rect.width / element.offsetWidth : 1 };
};

const boxOf = (element: HTMLElement, from: Place) => {
  const rect = element.getBoundingClientRect();
  return { x: (rect.left - from.x) / from.scale, y: (rect.top - from.y) / from.scale, w: rect.width / from.scale, h: rect.height / from.scale };
};

const radiusOf = (style: CSSStyleDeclaration, w: number, h: number): number => {
  const text = style.borderTopLeftRadius;
  const value = parseFloat(text) || 0;
  return Math.min(text.endsWith("%") ? (value / 100) * w : value, w / 2, h / 2);
};

const signatureOf = (element: HTMLElement, color: string): string =>
  [
    element.textContent,
    color,
    ...[...element.querySelectorAll("img, svg")].map((media) => (media instanceof SVGElement ? media.innerHTML : media.getAttribute("src"))),
  ].join("|");

/** Items right below `element`: named ones, wherever they are, and in a scene its other children too. */
const partsOf = (element: HTMLElement, isScene: boolean): HTMLElement[] => {
  const named = [...element.querySelectorAll<HTMLElement>(ITEM)].filter((item) => {
    const outer = item.parentElement!.closest(ITEM);
    return outer === element || !outer || !element.contains(outer);
  });
  if (!isScene) return named;
  const loose = [...element.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && !child.matches(`${ITEM}, [data-scene-press]`) && !child.querySelector(ITEM) && child.offsetWidth > 0,
  );
  return [...named, ...loose];
};

const copiesOf = (element: HTMLElement, isScene: boolean): Copy[] => {
  const from = placeOf(element);
  const keys = new Set<Copy["key"]>();
  return partsOf(element, isScene).flatMap((item) => {
    const style = getComputedStyle(item);
    const box = boxOf(item, from);
    // Nothing to see, and nothing to scale from: an amount that is not known yet.
    if (box.w <= 0 || box.h <= 0) return [];
    const isBox = item.hasAttribute("data-scene-box");
    const name = item.getAttribute("data-scene-item");
    const key = name && !keys.has(name) ? name : item;
    keys.add(key);
    return {
      key,
      element: item,
      ...box,
      r: radiusOf(style, box.w, box.h),
      isBox,
      color: style.backgroundColor,
      isRtl: style.direction === "rtl",
      signature: signatureOf(item, style.color),
      isPicture: !isBox && item.textContent.trim() === "" && item.querySelector("img, video") !== null,
      children: isBox ? copiesOf(item, false) : [],
    };
  });
};

export function measureShape(part: HTMLElement, scene: HTMLElement, root: Place): Shape {
  const style = getComputedStyle(scene);
  const box = boxOf(scene, root);
  return { part, scene, ...box, r: radiusOf(style, box.w, box.h), color: style.backgroundColor, shadow: style.boxShadow, items: copiesOf(scene, true) };
}
