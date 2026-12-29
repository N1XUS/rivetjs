// @rivetjs/cdk/modal/motion: a dialog comes out of what was pressed and folds into what it changed. For the `motion` prop of
// `ModalOverlay`. One number, 0 to 1, drives the opening, the way, the light of the dialog, its shadow and the dimmed page, so all of it
// turns round together, from the place and with the speed it has.
//
// - The layout is final from the start. Title, words and buttons stand where they are read; the dialog opens around them (`framesOf` of
//   `../panel-motion`) and is moved only as far as that opening needs to lie on what was pressed.
// - transform and opacity only, played by the browser: Safari draws a page that is busy, and an animated `clip-path`, on one thread.
// - What was pressed is never touched, and nothing is copied. The dialog comes in front of it and goes in front of it. Only something new
//   that the dialog becomes (`into`) waits unseen until the dialog lies on it.
// - No size, font or corner of anybody's styles is known here: all of it is read, and written in the overlay's own pixels, which are other
//   pixels than those of the window under a `zoom` or a scaled parent.
// - The dimmed page is a layer of its own while something moves: opacity on the overlay would dim the dialog with it.
// - A closed dialog keeps the last moment of its way until it is taken away, and everything is released with it: one layer less for an
//   instant would be seen as a flick.
// - A dialog whose content gets a line more or less grows to its new height.
// - At rest: no styles, no layers, no frames. The boxes around the dialog are `display: contents`.
// - The app's own CSS animation or transition on the overlay, the modal or the dialog wins: then this does nothing.
import { clamp, reducesMotion } from "../gestures/utils.ts";
import { springValue } from "../gestures/spring.ts";
import { framesOf, type Cut, type Frames, type Lie, type Styled } from "../panel-motion/frames.ts";
import { borrowStyles, paced, put, px, ramp, shadowOf } from "../panel-motion/layers.ts";
import type { Box } from "../panel-motion/types.ts";
import { exact, hasOwnMotion, isClear, pageLayer, scaleOf, wear as wearOn } from "./layers.ts";

export interface DialogParts {
  /** Covers the page and dims it. */
  overlay: HTMLElement;
  /** Holds the dialog. */
  modal: HTMLElement;
}

/** What a dialog becomes when it closes. */
export interface DialogFold {
  /** The element, or how to find it once the page has changed. */
  into: Element | (() => Element | null | undefined);
  /** The element goes away with the dialog: the dialog closes into the line where it was. */
  isRemoved?: boolean;
  /** Where a removed element was when the dialog was closed. */
  box?: Box;
}

export interface DialogSource {
  /** What the dialog comes out of. `null` when it was opened by code. */
  origin(): Element | null | undefined;
  /** What it becomes instead of going back, for this closing. */
  fold(): DialogFold | undefined;
  /** It is open already and has no entrance: drawn by the server, or `defaultOpen`. */
  isThere: boolean;
}

export interface DialogMotionController {
  /** Opens, or turns round on the way. Resolves when the dialog is there. `undefined`: nothing moves here, or the app's own CSS does it. */
  open(): Promise<void> | undefined;
  /** Closes. Resolves when nothing is seen any more; never when it is opened again on the way. `undefined`: as for `open`. */
  close(): Promise<void> | undefined;
  destroy(): void;
}

export interface DialogMotionOptions {
  /** How fast it opens and closes: the pace of a spring that never swings. Looks finished after about 5.9 / pace seconds. @default 21 and 28 */
  readonly opening?: number | undefined;
  readonly closing?: number | undefined;
  /** Asked on every opening: whether the dialog is only faded in, in 90 ms, and out again the same way. For what is opened with a key. */
  readonly isQuick?: (() => boolean) | undefined;
}

/** `attachDialogMotion`: the `motion` of a cdk `ModalOverlay`. */
export type DialogMotion = (parts: DialogParts, source: DialogSource) => DialogMotionController;

/** Open looks finished after 280 ms, closed after 180, another height after 220. */
const OPENING = 21;
const CLOSING = 28;
const GROWING = paced(24);
/** Reduced motion. */
const FADE = 100;
/** Opened with a key: nothing travels. */
const QUICK = 90;
/** Without something to come out of, the dialog rises by this much. */
const RISE = 8;
/** A part both have in common takes the dialog along only when it is this near: a long way is too much motion. */
const NEAR = 60;
/** Corners on the way, as parts of the dialog's own: when it closes into a line, and the least they are. */
const LINE_CORNER = 0.6;
const LEAST_CORNER = 1 / 3;
/** A change of height below this, or right after another one, is somebody else's motion. */
const LEAST = 8;
const APART = 100;

/** What the dialog looks like at the closed end. `press`: it lies on what was pressed. `rise`: there is nothing. */
type End = "press" | "become" | "vanish" | "rise";

interface Way extends Cut {
  x: number;
  y: number;
  end: End;
}

/** Everything that changes on the way, as numbers. */
interface Look extends Cut {
  x: number;
  y: number;
  dialog: number;
  words: number;
  /** What the dialog becomes. */
  target: number;
  shadow: number;
  page: number;
}

const NOWHERE: Way = { top: 0, right: 0, bottom: 0, left: 0, x: 0, y: RISE, end: "rise" };

/**
 * The words of an opening dialog wait until there is room for them, those of a closing one go first. The dialog is there after the first
 * quarter of its way, in front of what was pressed, and leaves over the last third.
 */
function lookOf(way: Way, at: number, to: 0 | 1): Look {
  const q = 1 - at;
  const isRise = way.end === "rise";
  return {
    top: way.top * q,
    right: way.right * q,
    bottom: way.bottom * q,
    left: way.left * q,
    x: way.x * q,
    y: way.y * q,
    dialog: isRise ? at : way.end === "vanish" ? 1 : ramp(at, 0, to ? 0.23 : 0.37),
    words: isRise ? 1 : to ? ramp(at, 0.23, 0.43) : ramp(at, 0.4, 0.47),
    target: way.end === "become" ? 1 - ramp(at, 0.1, 0.27) : 1,
    shadow: ramp(at, 0.37, 0.63),
    page: at,
  };
}

const lengthOf = (value: string, whole: number): number => (value.endsWith("%") ? (parseFloat(value) / 100) * whole : parseFloat(value)) || 0;

/** Where an element lies in the window when nothing moves: what a list is sliding right now is on its way to somewhere. */
function boxOf(element: Element | null | undefined, scale: number): Box | null {
  if (!element?.isConnected || !element.getClientRects().length) return null;
  let { left, top } = element.getBoundingClientRect();
  const { width, height } = element.getBoundingClientRect();
  for (let box: Element | null = element; box; box = box.parentElement) {
    if (!box.getAnimations().length) continue;
    const { transform } = getComputedStyle(box);
    if (transform === "none") continue;
    const { m41, m42 } = new DOMMatrixReadOnly(transform);
    left -= m41 * scale;
    top -= m42 * scale;
  }
  return left <= innerWidth && top <= innerHeight && left + width >= 0 && top + height >= 0 ? { left, top, width, height } : null;
}

/** The parts of a dialog that are drawn: a part without a box of its own stands for what is in it. */
const partsOf = (element: Element): HTMLElement[] =>
  ([...element.children] as HTMLElement[]).flatMap((part) => (part.style && getComputedStyle(part).display === "contents" ? partsOf(part) : [part]));

/** How far a part of a side has to go to lie within it. */
const missing = (at: number, length: number, from: number, size: number): number =>
  at < from ? at - from : at + length > from + size ? at + length - from - size : 0;

/** From a dialog at rest to a box: how far it moves, and what is cut off then. */
export function wayTo(dialog: Box, box: Box, near?: { x: number; y: number }): Omit<Way, "end"> {
  const x = near?.x ?? missing(box.left, Math.min(box.width, dialog.width), dialog.left, dialog.width);
  const y = near?.y ?? missing(box.top, Math.min(box.height, dialog.height), dialog.top, dialog.height);
  const left = clamp(box.left - dialog.left - x, 0, dialog.width);
  const top = clamp(box.top - dialog.top - y, 0, dialog.height);
  return { x, y, left, top, right: Math.max(0, dialog.width - left - box.width), bottom: Math.max(0, dialog.height - top - box.height) };
}

const PADDING = ["top", "right", "bottom", "left"].map((side) => `padding-${side}`);
const CORNERS = ["top-left", "top-right", "bottom-right", "bottom-left"].map((corner) => `border-${corner}-radius`);

/** What the dialog looks like from outside: its layout, to see that it changed. */
interface Rest {
  top: number;
  width: number;
  height: number;
  /** Its parts, from its upper edge. */
  parts: Map<HTMLElement, number>;
  view: string;
}

const viewOf = (): string => [innerWidth, innerHeight, Math.round(window.visualViewport?.height ?? 0)].join();

export function attachDialogMotion({ overlay, modal }: DialogParts, source: DialogSource, options: DialogMotionOptions = {}): DialogMotionController {
  if (typeof overlay.animate !== "function") return { open: () => undefined, close: () => undefined, destroy() {} };
  const { ownerDocument: doc } = overlay;
  const view = doc.defaultView!;
  /** Styles of the parts, given back when nothing moves any more. */
  const own = borrowStyles();
  /** What waits unseen until the dialog has become it. */
  const waiting = borrowStyles();
  let state: "closed" | "opening" | "open" | "closing" = source.isThere ? "open" : "closed";
  let isOwn = false;
  let frames: Frames | undefined;
  let way: Way | undefined;
  /** Turned round, or sent somewhere else: what was seen then, and by how much that is not what the way says. It fades out. */
  let turn: { at: number; gap: Look } | undefined;
  let to: 0 | 1 = 1;
  let isCut = false;
  let dialogBox: Box = { left: 0, top: 0, width: 0, height: 0 };
  let lie: Lie | undefined;
  let words: [HTMLElement, number][] = [];
  let shadow: HTMLElement | undefined;
  let page: HTMLElement | undefined;
  /** What the dialog becomes, and how opaque it is by itself. */
  let target: [HTMLElement, number] | undefined;
  /** Of the overlay (`scaleOf`). */
  let scale = 1;
  let fading: Animation | undefined;
  let isQuick = false;
  let running: Promise<void> = Promise.resolve();
  let rest = (): void => {};
  let arrive = (): void => {};

  /** The dialog, or the modal around it when that is what is drawn. */
  const findPanel = (): HTMLElement => {
    const dialog = modal.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]');
    const { backgroundColor, backgroundImage, boxShadow } = getComputedStyle(modal);
    return dialog && isClear(backgroundColor) && backgroundImage === "none" && boxShadow === "none" ? dialog : modal;
  };
  let panel = findPanel();

  /** From pixels of the window to those of the overlay. */
  const local = ({ left, top, width, height }: Box): Box => ({ left: left / scale, top: top / scale, width: width / scale, height: height / scale });
  /** A dialog that is turned, scaled or zoomed itself cannot be cut by boxes around it. */
  const isPlain = (): boolean => {
    const { transform, rotate, scale: size } = getComputedStyle(panel);
    const { a, b, c, d } = new DOMMatrixReadOnly(transform === "none" ? "" : transform);
    const isTurned = a !== 1 || b !== 0 || c !== 0 || d !== 1 || [rotate, size].some((value) => value && value !== "none");
    return !isTurned && Math.abs(scaleOf(panel) / scaleOf(overlay) - 1) < 0.005;
  };

  const wear = (element: HTMLElement, styles: Record<string, string>): void => wearOn(own, element, styles);
  /** The boxes take part in no layout. */
  const release = (): void => {
    if (!frames) return;
    frames.off();
    for (let box = frames.outer; box !== panel; box = box.firstElementChild as HTMLElement) box.style.display = "contents";
  };
  const wrap = (): Frames => {
    frames = framesOf(panel);
    release();
    return frames;
  };

  const lookAt = (at: number): Look => {
    const look = lookOf(way!, at, to);
    if (turn) {
      const left = to ? (1 - at) / (1 - turn.at || 1) : at / (turn.at || 1);
      for (const name of Object.keys(look) as (keyof Look)[]) look[name] += turn.gap[name] * left;
    }
    for (const name of ["dialog", "words", "target", "shadow", "page"] as const) look[name] = clamp(look[name], 0, 1);
    for (const name of ["top", "right", "bottom", "left"] as const) look[name] = Math.max(0, look[name]);
    return look;
  };

  const value = springValue(0, {
    precision: 0.004,
    pose: (now) => {
      if (!way) return [];
      const look = lookAt(clamp(now, 0, 1));
      const { x, y, top, left } = look;
      const move = `translate(${px(x)}, ${px(y)})`;
      const styles: Styled[] = isCut ? frames!.pose(look, x, y) : [[panel, { transform: move }]];
      styles[styles.length - 1]![1].opacity = look.dialog;
      for (const [element, opacity] of words) styles.push([element, { opacity: look.words * opacity }]);
      if (shadow) {
        const wide = Math.max(0, 1 - (left + look.right) / dialogBox.width).toFixed(4);
        const high = Math.max(0, 1 - (top + look.bottom) / dialogBox.height).toFixed(4);
        styles.push([shadow, { transform: `translate(${px(x + left)}, ${px(y + top)}) scale(${wide}, ${high})`, opacity: look.shadow * look.dialog }]);
      }
      if (target) styles.push([target[0], { opacity: look.target * target[1] }]);
      if (page) styles.push([page, { opacity: look.page }]);
      return styles;
    },
  });

  /** Nothing is left of the way. */
  const clear = (): void => {
    release();
    own.giveBack();
    waiting.giveBack();
    for (const layer of [shadow, page]) layer?.remove();
    shadow = page = target = way = turn = lie = undefined;
    words = [];
    isCut = false;
  };

  /** Holds the dialog where the layout put it, `height` high: from here on it can be cut and moved. */
  const hold = (rect: Box, height = rect.height): void => {
    const parent = (panel.offsetParent as HTMLElement | null) ?? overlay;
    const around = local(parent.getBoundingClientRect());
    const { borderLeftWidth, borderTopWidth } = getComputedStyle(parent);
    // `clientLeft` knows of a scrollbar on that side, but not of parts of a pixel.
    const partOf = (border: string): number => (parseFloat(border) || 0) - Math.round(parseFloat(border) || 0);
    const left = rect.left - around.left - parent.clientLeft - partOf(borderLeftWidth) + parent.scrollLeft;
    const top = rect.top - around.top - parent.clientTop - partOf(borderTopWidth) + parent.scrollTop;
    const room = local(modal.getBoundingClientRect());
    const inner = getComputedStyle(panel);
    // Its paddings may be parts of another box than the one it lies in now.
    const paddings = PADDING.map((name) => [name, inner.getPropertyValue(name)]);
    const isScrolling = /auto|scroll/.test(getComputedStyle(overlay).overflowY);
    // The modal keeps its room, and with it the overlay its scroll position.
    if (modal !== panel) wear(modal, { "box-sizing": "border-box", "min-width": exact(room.width), "min-height": exact(room.height) });
    if (isScrolling) wear(overlay, { "overflow-x": "hidden", "overflow-y": "hidden" });
    wear(panel, {
      ...Object.fromEntries(paddings),
      position: "absolute",
      left: exact(left),
      top: exact(top),
      right: "auto",
      bottom: "auto",
      width: exact(rect.width),
      height: exact(height),
      translate: "none",
      "grid-row-start": "auto",
      "grid-row-end": "auto",
      "grid-column-start": "auto",
      "grid-column-end": "auto",
      "margin-top": "0",
      "margin-right": "0",
      "margin-bottom": "0",
      "margin-left": "0",
      "min-width": "0",
      "max-width": "none",
      "min-height": "0",
      "max-height": "none",
      "box-sizing": "border-box",
      "pointer-events": "auto",
    });
  };
  const castShadow = (): void => {
    shadow = shadowOf(panel, frames!.outer);
    put(shadow, lie!);
  };

  /** The dimmed page, as a layer behind the overlay. Reads now, and gives what puts it there. */
  const dim = (): (() => void) => {
    const behind = pageLayer(overlay, scale, own);
    page = behind?.layer;
    return () => behind?.put();
  };

  /** A part both have (`data-shared`), when it is near: then the dialog starts where that part is. */
  const nearPart = (origin: Element, seen: Look | undefined): { x: number; y: number } | undefined => {
    const part = origin.matches("[data-shared]") ? origin : origin.querySelector("[data-shared]");
    const name = part?.getAttribute("data-shared");
    const same = part && [...panel.querySelectorAll("[data-shared]")].find((element) => element.getAttribute("data-shared") === name);
    if (!same) return undefined;
    const [small, big] = [local(part.getBoundingClientRect()), local(same.getBoundingClientRect())];
    const x = small.left + small.width / 2 - big.left - big.width / 2 + (seen?.x ?? 0);
    const y = small.top + small.height / 2 - big.top - big.height / 2 + (seen?.y ?? 0);
    return Math.hypot(x, y) <= NEAR ? { x, y } : undefined;
  };

  /** Finds the closed end of the way. `seen`: what is seen now, when the dialog is on a way already. */
  const aim = (seen: Look | undefined, at: number): void => {
    const fold = to ? undefined : source.fold();
    const into = fold && (typeof fold.into === "function" ? fold.into() : fold.into);
    const origin = source.origin();
    const hadTarget = !!target;
    target = undefined;
    waiting.giveBack();
    let box: Box | null = null;
    let end: End = "press";
    let from: Element | null | undefined = origin;
    if (fold?.isRemoved) {
      const line = fold.box ?? boxOf(into, scale);
      const was = line && local(line);
      box = was && { left: was.left, top: was.top, width: was.width, height: 0 };
      end = "vanish";
      from = null;
    } else if (into) {
      box = boxOf(into, scale);
      from = into;
      end = "become";
    }
    if (box && end === "become") {
      box = local(box);
      // A list may be fading it in right now: then its own opacity is not what is seen.
      target = [into as HTMLElement, into!.getAnimations().length ? 1 : Number(getComputedStyle(into!).opacity)];
      waiting.take(target[0], ["opacity"]);
    }
    if (!box) {
      box = boxOf(origin, scale);
      box &&= local(box);
      end = "press";
      from = origin;
    }
    if (!box) way = NOWHERE;
    else {
      isCut = true;
      if (!frames) wrap();
      way = { ...wayTo(dialogBox, box, end === "press" ? nearPart(from!, seen) : undefined), end };
    }
    if (isCut) {
      const style = getComputedStyle(panel);
      const other = from && box ? getComputedStyle(from) : undefined;
      // It ends with its own corners: never rounder than the dialog, or its corners would jump out at the end.
      const radius = CORNERS.map((name) => {
        const whole = lengthOf(style.getPropertyValue(name), dialogBox.width);
        const round = other ? Math.min((lengthOf(other.getPropertyValue(name), box!.width) * scaleOf(from!)) / scale, box!.height / 2) : whole * LINE_CORNER;
        return px(Math.min(whole, Math.max(whole * LEAST_CORNER, round)));
      }).join(" ");
      if (!lie) lie = framesLie();
      // Turned towards something else, every corner may be on its way.
      frames!.place(lie, seen ? { top: 1, right: 2, bottom: 3, left: 4 } : way, radius);
      if (!shadow) castShadow();
    }
    turn = undefined;
    if (!seen) return;
    const next = lookOf(way, at, to);
    const gap = { ...seen };
    for (const name of Object.keys(gap) as (keyof Look)[]) gap[name] -= next[name];
    // A row nobody has seen yet does not shine through.
    if (!hadTarget) gap.target = 0;
    turn = { at, gap };
  };
  const framesLie = (): Lie => {
    frames!.off();
    return frames!.lie();
  };

  /** From rest: measures the dialog and takes it out of the layout. */
  const lift = (): void => {
    // The app may have drawn another dialog into the modal.
    if (!panel.isConnected) {
      panel = findPanel();
      frames = undefined;
      sizes?.disconnect();
      sizes = undefined;
    }
    scale = scaleOf(overlay);
    const rect = (dialogBox = local(panel.getBoundingClientRect()));
    // All that is read before anything is written: one layout, not one for each.
    const putPage = dim();
    words = partsOf(panel).flatMap((element): [HTMLElement, number][] => {
      // Not the buttons for screen readers.
      if (!element.style || (element.offsetWidth <= 1 && element.offsetHeight <= 1)) return [];
      return [[element, Number(getComputedStyle(element).opacity)]];
    });
    for (const [element] of words) own.take(element, ["opacity"]);
    own.take(panel, ["transform", "opacity"]);
    hold(rect);
    frames?.off();
    putPage();
  };

  /** Less motion was asked for, or none that takes time. */
  const fade = (): void => {
    const from = to && !fading && !way ? 0 : Number(getComputedStyle(overlay).opacity);
    fading?.cancel();
    if (way) clear();
    own.take(overlay, ["opacity"]);
    overlay.style.opacity = String(to);
    const mine = (fading = overlay.animate([{ opacity: from }, { opacity: to }], { duration: isQuick ? QUICK : FADE }));
    mine.onfinish = () => {
      if (fading !== mine) return;
      fading = undefined;
      value.set(to);
      rest();
    };
  };

  const go = (next: 0 | 1): Promise<void> => {
    const velocity = value.velocity();
    settle();
    value.stop();
    const at = clamp(value.get(), 0, 1);
    const seen = way && lookAt(at);
    arrive();
    to = next;
    state = to ? "opening" : "closing";
    overlay.inert = !to;
    return new Promise((resolve) => {
      arrive = to ? resolve : () => {};
      rest = () => {
        state = to ? "open" : "closed";
        if (to) {
          const { top, width, height } = dialogBox;
          const was = way && { top: top + overlay.scrollTop, width, height };
          clear();
          own.giveBack();
          watch(was);
        }
        resolve();
      };
      if (fading || isQuick || reducesMotion()) return fade();
      if (!way) lift();
      aim(seen, at);
      value.to(to, { velocity, ...paced((to ? options.opening : options.closing) ?? (to ? OPENING : CLOSING)), onRest: () => rest() });
    });
  };

  /* Another height, while the dialog is open. */
  let known: Rest | undefined;
  let changed = 0;
  let sizes: ResizeObserver | undefined;
  let growth: { from: Rest; now: Rest; high: number; moved: [element: HTMLElement, way: number, own: string][] } | undefined;
  const edge = springValue(1, {
    precision: 0.004,
    pose: (at) => {
      if (!growth) return [];
      const q = 1 - clamp(at, 0, 1);
      const { from, now, high, moved } = growth;
      const height = now.height + (from.height - now.height) * q;
      const y = (from.top - now.top) * q;
      const styles: Styled[] = frames!.pose({ top: 0, left: 0, right: 0, bottom: high - height }, 0, y);
      if (shadow) styles.push([shadow, { transform: `translate(0, ${px(y)}) scale(1, ${(height / high).toFixed(4)})` }]);
      for (const [element, way, own] of moved) styles.push([element, { transform: `translateY(${px(way * q)}) ${own}` }]);
      return styles;
    },
  });
  const read = (): Rest => {
    scale = scaleOf(overlay);
    const { top, width, height } = local(panel.getBoundingClientRect());
    const parts = new Map(partsOf(panel).map((part) => [part, part.getBoundingClientRect().top / scale - top]));
    return { top: top + overlay.scrollTop, width, height, parts, view: viewOf() };
  };
  /** Ends a change of height at once. */
  function settle(): void {
    if (!growth) return;
    edge.set(1);
    growth = undefined;
    clear();
  }
  const grow = (from: Rest, now: Rest): void => {
    // Rows that move in the dialog take its edges along (`../list-motion`).
    if (!isPlain() || modal.querySelector("[data-list-ground], [data-list-leaving]")) return;
    const rect = local(panel.getBoundingClientRect());
    const high = Math.max(from.height, now.height);
    if (!frames) wrap();
    own.take(panel, ["transform"]);
    const { paddingBottom } = getComputedStyle(panel);
    hold(rect, high);
    if (high > now.height) wear(panel, { "padding-bottom": exact(parseFloat(paddingBottom) + high - now.height) });
    isCut = true;
    lie = framesLie();
    frames!.place(lie, { top: 0, left: 0, right: 0, bottom: 1 }, getComputedStyle(panel).borderRadius);
    castShadow();
    const moved = [...now.parts].flatMap(([element, top]): [HTMLElement, number, string][] => {
      const was = from.parts.get(element);
      if (was === undefined || Math.abs(was - top) < 0.02 || !element.style) return [];
      own.take(element, ["transform"]);
      const { transform } = getComputedStyle(element);
      return [[element, was - top, transform === "none" ? "" : transform]];
    });
    growth = { from, now, high, moved };
    edge.set(0);
    edge.to(1, {
      ...GROWING,
      onRest: () => {
        settle();
        // Something came while the dialog was held.
        look();
      },
    });
  };
  /** The layout may have changed. */
  function look(): void {
    if (state !== "open" || growth || !panel.isConnected) return;
    const before = known;
    const now = (known = read());
    if (!before) return;
    const way = Math.abs(now.height - before.height);
    if (way < 1) return;
    const time = performance.now();
    const isAlone = time - changed > APART;
    changed = time;
    const isSame = now.width === before.width && now.view === before.view && now.height > 0 && before.height > 0;
    if (way >= LEAST && isAlone && isSame && doc.visibilityState === "visible" && !reducesMotion()) grow(before, now);
  }
  /** At rest, open. `was`: where the dialog was held on its way. The layout may have moved on since, for a keyboard that came. */
  const watch = (was?: Omit<Rest, "parts" | "view">): void => {
    if (typeof ResizeObserver !== "function") return;
    known = read();
    const isMoved = was && was.width === known.width && Math.abs(was.top - known.top) + Math.abs(was.height - known.height) >= 1;
    if (isMoved && !reducesMotion()) grow({ ...known, ...was }, known);
    if (sizes) return;
    sizes = new ResizeObserver(look);
    sizes.observe(panel);
  };

  /** A new row may not be on the page yet: the change that makes it is under way. Asks again a moment later, before anything is drawn. */
  let late: Promise<void> | undefined;
  const isLate = (): boolean => {
    const into = source.fold()?.into;
    return typeof into === "function" && !into();
  };

  /** A dialog that is not drawn has nothing to move. */
  const hasLayout = (): boolean => panel.offsetWidth > 0 && panel.offsetHeight > 0;
  const leaveIt = (): undefined => {
    isOwn = true;
    settle();
    clear();
    sizes?.disconnect();
    overlay.removeAttribute("data-motion");
    modal.removeAttribute("data-motion");
    return undefined;
  };

  // The layout changes for good on the way: over, at once.
  let width = view.innerWidth;
  const onResize = (): void => {
    if (view.innerWidth === width) return;
    width = view.innerWidth;
    settle();
    if (state !== "opening" && state !== "closing") return;
    fading?.cancel();
    fading = undefined;
    value.set(to);
    rest();
  };
  view.addEventListener("resize", onResize);

  // First, before the dialog takes focus: putting an element into another one takes its focus away.
  if (source.isThere) watch();
  else wrap();

  return {
    open() {
      if (isOwn) return undefined;
      late = undefined;
      if (state === "open" || state === "opening") return running;
      if (state === "closed") {
        if (!hasLayout()) return void (state = "open");
        if (hasOwnMotion(overlay, modal, panel, "data-entering") || !isPlain()) return leaveIt();
        isQuick = !!options.isQuick?.();
      }
      return (running = go(1));
    },
    close() {
      if (isOwn) return undefined;
      if (state === "closing") return running;
      if (late) return late;
      if (state === "open") {
        value.set(1);
        settle();
        if (!hasLayout()) return void (state = "closed");
        if (hasOwnMotion(overlay, modal, panel, "data-exiting") || !isPlain()) return leaveIt();
      }
      if (!isLate()) return (running = go(0));
      const mine = (late = new Promise((resolve) => {
        queueMicrotask(() => {
          if (late !== mine) return;
          late = undefined;
          void (running = go(0)).then(resolve);
        });
      }));
      return mine;
    },
    destroy() {
      late = undefined;
      view.removeEventListener("resize", onResize);
      sizes?.disconnect();
      value.stop();
      edge.stop();
      growth = undefined;
      fading?.cancel();
      fading = undefined;
      clear();
      own.giveBack();
      frames?.remove();
      arrive();
    },
  };
}
