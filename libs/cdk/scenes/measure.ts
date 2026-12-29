/** One occurrence of an item, in one scene. Places are relative to the box around it. */
export interface Copy {
  /** The name shared between scenes; the element itself when it has none. */
  key: string | HTMLElement;
  /** The element that shows this copy. */
  element: HTMLElement;
  /** Left edge in pixels of its box. */
  x: number;
  /** Top edge in pixels of its box. */
  y: number;
  /** Width as it is laid out. */
  w: number;
  /** Height as it is laid out. */
  h: number;
  /** Radius of its corners in pixels. */
  r: number;
  /** Has a background of its own that changes shape. Its items are `children`. */
  isBox: boolean;
  /** Background color as the browser computed it. */
  color: string;
  /** Its words begin at the right. */
  isRtl: boolean;
  /** Two copies that show the same have the same signature. */
  signature: string;
  /** A picture that covers the whole item. */
  isPicture: boolean;
  /** Items inside of a box, none otherwise. */
  children: Copy[];
}

/** The box of a scene, relative to the root. */
export interface Shape {
  /** The element with `data-scene-name` on it. */
  scene: HTMLElement;
  /** The element with `data-scene-part` around it. */
  part: HTMLElement;
  /** Left edge in pixels of the root. */
  x: number;
  /** Top edge in pixels of the root. */
  y: number;
  /** Width as it is laid out. */
  w: number;
  /** Height as it is laid out. */
  h: number;
  /** Radius of its corners in pixels. */
  r: number;
  /** Background color as the browser computed it. */
  color: string;
  /** Computed `box-shadow`, or the word `none`. */
  shadow: string;
  /** Everything in the scene that can travel. */
  items: Copy[];
}

/** Where an element is on the screen. */
export interface Place {
  /** Left edge from the left of the screen. */
  x: number;
  /** Top edge from the top of the screen. */
  y: number;
  /** An ancestor may be scaled: a page that is swiped back, a pressed pill. */
  scale: number;
}

/** Selector of a named thing in a scene. */
const ITEM = "[data-scene-item]";

/** Reads where an element is, and how much it is scaled. */
export const placeOf = (element: HTMLElement): Place => {
  const rect = element.getBoundingClientRect();
  // `offsetWidth` is rounded: a difference below a pixel is no scale, and would make a line of text wrap.
  const isScaled = element.offsetWidth > 0 && Math.abs(rect.width - element.offsetWidth) >= 1;
  return { x: rect.left, y: rect.top, scale: isScaled ? rect.width / element.offsetWidth : 1 };
};

/** Box of an element relative to `from`, without the scale around it. */
const boxOf = (element: HTMLElement, from: Place) => {
  const rect = element.getBoundingClientRect();
  return {
    x: (rect.left - from.x) / from.scale,
    y: (rect.top - from.y) / from.scale,
    w: rect.width / from.scale,
    h: rect.height / from.scale,
  };
};

/** Radius in pixels, never more than half of a side. */
const radiusOf = (style: CSSStyleDeclaration, w: number, h: number): number => {
  const text = style.borderTopLeftRadius;
  const value = parseFloat(text) || 0;
  return Math.min(text.endsWith("%") ? (value / 100) * w : value, w / 2, h / 2);
};

/** Words, color and pictures of an element as one text to compare. */
const signatureOf = (element: HTMLElement, color: string): string =>
  [
    element.textContent,
    color,
    ...[...element.querySelectorAll("img, svg")].map((media) =>
      media instanceof SVGElement ? media.innerHTML : media.getAttribute("src"),
    ),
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
      child instanceof HTMLElement &&
      !child.matches(`${ITEM}, [data-scene-press]`) &&
      !child.querySelector(ITEM) &&
      child.offsetWidth > 0,
  );
  return [...named, ...loose];
};

/** Measures the items below an element, and those inside of boxes. */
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

/** Measures a scene that is laid out. Only called when a change starts, never per frame. */
export function measureShape(part: HTMLElement, scene: HTMLElement, root: Place): Shape {
  const style = getComputedStyle(scene);
  const box = boxOf(scene, root);
  return {
    part,
    scene,
    ...box,
    r: radiusOf(style, box.w, box.h),
    color: style.backgroundColor,
    shadow: style.boxShadow,
    items: copiesOf(scene, true),
  };
}

/** Tells whether a scene that is in both lists has another size now. */
export const isResized = (last: Shape[], now: Shape[]): boolean =>
  last.some((a) =>
    now.some((b) => b.scene === a.scene && (Math.abs(a.w - b.w) > 0.5 || Math.abs(a.h - b.h) > 0.5)),
  );
