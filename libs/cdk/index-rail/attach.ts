// A narrow column of letters beside a long list: a thumb on it opens the letters around itself like a lens and takes the list
// to the section. Reads its parts by attribute:
//   [data-index-rail]                                  as high as its letters, spread evenly
//     [data-index-letter=<section>] (a button) > [data-index-dot], [data-index-label]
//   [data-index-section=<section>]                     in the target, one per letter
// At rest the look is CSS: which letters fit and which are dots needs no code. This file writes only while a thumb is on it.
import { attachHold, clamp, directionOf, moveFocus, reducesMotion, springValue, tick, type Gesture } from "../gestures/index.tsx";

export interface IndexRailOptions {
  /** What scrolls. Left out, the page. */
  target?: () => HTMLElement | null | undefined;
  /** The thumb or a key reached another letter. The list is there already, when it has that section. */
  onSectionChange?: (section: string) => void;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** The one letter the Tab key reaches is another one. With it the app writes the `tabindex`; without it the rail does. */
  onRove?: (section: string) => void;
}

export interface IndexRailController extends Gesture {
  /** Takes the list to a section and the focus into it, for a click without a pointer. */
  go(section: string): void;
  /** Arrow keys, Home and End on the letters. */
  key(event: KeyboardEvent): void;
}

/** How strongly the letters part around the thumb. */
const LENS = 1.3;
/** How far the letters come out from under the thumb, in px. */
const OUT = 30;
/** Letters closer than this while open: one of them is a dot. */
const APART = 15;
/** Dots closer than this to a letter are left out. */
const CLEAR = 8;
/** Open this far the letters are chosen around the thumb, below it by CSS. */
const CHOSEN = 0.35;

const controllers = new WeakMap<HTMLElement, IndexRailController>();

/** Where the middle of a letter goes that rests at `base`, with the thumb at `y`. `open` is 0 to 1. */
export const lens = (base: number, y: number, height: number, open: number): number => {
  const away = base - y;
  const side = away < 0 ? y : height - y;
  if (side <= 0) return base;
  const share = Math.abs(away) / side;
  const strength = LENS * open;
  return y + Math.sign(away) * side * (((strength + 1) * share) / (strength * share + 1));
};

/** Which letters stay letters around the one at `active`: outwards, each at least `APART` from the one before. The ends always stay. */
export const around = (places: readonly number[], active: number): Set<number> => {
  const on = new Set([active]);
  const last = places.length - 1;
  for (const step of [1, -1])
    for (let i = active + step, from = places[active]!; i >= 0 && i <= last; i += step)
      if (Math.abs(places[i]! - from) >= APART) {
        on.add(i);
        from = places[i]!;
      }
  for (const [end, step] of [
    [0, 1],
    [last, -1],
  ] as const) {
    if (on.has(end)) continue;
    let next = end;
    while (!on.has(next)) next += step;
    if (next === active) continue;
    if (Math.abs(places[next]! - places[end]!) < APART) on.delete(next);
    on.add(end);
  }
  return on;
};

const isCrowded = (places: readonly number[], on: ReadonlySet<number>, i: number): boolean => {
  for (const other of on) if (Math.abs(places[other]! - places[i]!) < CLEAR) return true;
  return false;
};

export function attachIndexRail(rail: HTMLElement, options: IndexRailOptions = {}): IndexRailController {
  const existing = controllers.get(rail);
  if (existing) return existing;
  const document = rail.ownerDocument;

  let letters: HTMLElement[] = [];
  let top = 0;
  let height = 0;
  /** The thumb, from the top of the rail. */
  let y = 0;
  let direction: 1 | -1 = 1;
  let active = -1;
  let isPressed = false;
  let offsets = new Map<string, number>();

  const sectionOf = (letter: HTMLElement): string => letter.dataset.indexLetter ?? "";
  const scroller = (): HTMLElement => options.target?.() ?? (document.scrollingElement as HTMLElement);
  const find = (section: string): HTMLElement | null => {
    const root = options.target?.() ?? document;
    return root.querySelector<HTMLElement>(`[data-index-section="${CSS.escape(section)}"]`);
  };

  /** Everything a thumb needs, read once when it lands. */
  const measure = (): void => {
    letters = [...rail.querySelectorAll<HTMLElement>("[data-index-letter]")];
    const box = rail.getBoundingClientRect();
    top = box.top;
    height = box.height;
    direction = directionOf(rail);
    const list = scroller();
    const isPage = list === document.scrollingElement;
    const start =
      (isPage ? 0 : list.getBoundingClientRect().top + list.clientTop) - list.scrollTop + (parseFloat(getComputedStyle(list).scrollPaddingTop) || 0);
    offsets = new Map();
    for (const element of (options.target?.() ?? document).querySelectorAll<HTMLElement>("[data-index-section]"))
      offsets.set(element.dataset.indexSection!, element.getBoundingClientRect().top - start);
  };

  const draw = (open: number): void => {
    const places = letters.map((_, i) => lens(((i + 0.5) / letters.length) * height, y, height, open));
    const on = open > CHOSEN && active >= 0 ? around(places, active) : undefined;
    letters.forEach((letter, i) => {
      const base = ((i + 0.5) / letters.length) * height;
      const near = open * Math.exp(-((base - y) ** 2) / 700);
      letter.style.transform = open ? `translate(${-OUT * near * direction}px, ${places[i]! - base}px) scale(${1 + 1.1 * near ** 1.5})` : "";
      if (on) letter.setAttribute("data-shown", on.has(i) ? "true" : isCrowded(places, on, i) ? "none" : "false");
      else letter.removeAttribute("data-shown");
    });
  };
  const open = springValue(0, { draw, precision: 0.01 });
  const show = (): void => {
    rail.setAttribute("data-open", "");
    rail.setAttribute("data-active", "");
    // Opened by a key it stands still from here on; a thumb keeps moving it.
    const rest = (): void => void (isPressed || rail.removeAttribute("data-active"));
    if (!reducesMotion()) return open.to(1, { stiffness: 420, damping: 34, onRest: rest });
    open.set(1);
    rest();
  };
  const hide = (): void => {
    const rest = (): void => {
      draw(0);
      rail.removeAttribute("data-open");
      rail.removeAttribute("data-active");
    };
    rail.setAttribute("data-active", "");
    if (!reducesMotion()) return open.to(0, { onRest: rest });
    open.set(0);
    rest();
  };

  const reach = (index: number): void => {
    if (index === active || !letters[index]) return;
    active = index;
    if (!options.isSilent) tick(5);
    const section = sectionOf(letters[index]!);
    const offset = offsets.get(section);
    if (offset !== undefined) scroller().scrollTo({ top: offset, behavior: "instant" });
    options.onSectionChange?.(section);
  };
  const point = (event: PointerEvent): void => {
    y = clamp(event.clientY - top, 0, height);
    reach(clamp(Math.floor((y / height) * letters.length), 0, letters.length - 1));
    if (open.isMoving) return;
    draw(open.get());
  };
  /** The one letter the Tab key reaches. */
  const rove = (letter: HTMLElement): void => {
    if (options.onRove) return options.onRove(sectionOf(letter));
    for (const other of rail.querySelectorAll<HTMLElement>("[data-index-letter]")) other.tabIndex = other === letter ? 0 : -1;
  };
  const leave = (): void => {
    isPressed = false;
    const last = letters[active];
    if (last) {
      rove(last);
      // Sections that were drawn on the way may have other heights now.
      const section = find(sectionOf(last));
      if (section) {
        measure();
        scroller().scrollTo({ top: offsets.get(sectionOf(last)), behavior: "instant" });
      }
    }
    active = -1;
    hide();
  };

  const hold = attachHold(rail, {
    delay: 0,
    slack: Infinity,
    canStart: () => !options.isDisabled,
    onPress(event) {
      isPressed = true;
      active = -1;
      measure();
      point(event);
      show();
    },
    onHold() {},
    onMove: point,
    onEnd: leave,
    onAbandon: leave,
  });

  const focus = (event: FocusEvent): void => {
    const letter = (event.target as Element).closest<HTMLElement>("[data-index-letter]");
    if (!letter || isPressed || options.isDisabled || !letter.matches(":focus-visible")) return;
    measure();
    active = letters.indexOf(letter);
    y = ((active + 0.5) / letters.length) * height;
    rove(letter);
    if (open.get() === 1) draw(1);
    else show();
  };
  const blur = (event: FocusEvent): void => {
    if (isPressed || !rail.hasAttribute("data-open") || rail.contains(event.relatedTarget as Node | null)) return;
    active = -1;
    hide();
  };
  rail.addEventListener("focusin", focus);
  rail.addEventListener("focusout", blur);

  const self: IndexRailController = {
    go(section) {
      if (options.isDisabled) return;
      measure();
      active = -1;
      reach(letters.findIndex((letter) => sectionOf(letter) === section));
      const element = find(section);
      if (!element) return;
      if (!element.hasAttribute("tabindex")) element.tabIndex = -1;
      moveFocus(element);
    },
    key(event) {
      const letter = (event.target as Element).closest<HTMLElement>("[data-index-letter]");
      if (!letter || options.isDisabled) return;
      const all = [...rail.querySelectorAll<HTMLElement>("[data-index-letter]")];
      const at = all.indexOf(letter);
      const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      if (!all[next]) return;
      measure();
      reach(next);
      all[next].focus({ preventScroll: true });
    },
    press: hold.press,
    cancel: hold.cancel,
    destroy() {
      hold.destroy();
      open.stop();
      draw(0);
      rail.removeAttribute("data-open");
      rail.removeAttribute("data-active");
      rail.removeEventListener("focusin", focus);
      rail.removeEventListener("focusout", blur);
      controllers.delete(rail);
    },
  };
  controllers.set(rail, self);
  return self;
}
