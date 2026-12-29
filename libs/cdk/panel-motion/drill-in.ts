// A submenu that opens in the panel of its parent, for fingers and narrow windows. The pressed row rises to the top and leads back, the
// other rows go, the submenu comes from under the row, and the edge of the panel follows.
//
// Both menus keep what they are: the submenu is a popover of its own that lies, without a background, on the panel of its parent. The
// panel gets the height of what is seen in it.
import { reducesMotion } from "../gestures/utils.ts";
import { springValue } from "../gestures/spring.ts";
import { framesOf, type Styled } from "./frames.ts";
import { borrowStyles, paced, px, put, ramp, scaleOf, shadowOf } from "./layers.ts";
import { handleOf, wordsOf, type Follower } from "./panel.ts";
import type { Box, DrillInPlace, PanelMotionController } from "./types.ts";

/** There after about 280 ms, back a little sooner. */
const GOING = paced(19);
const RETURNING = paced(23);
/** Narrower windows have no place for two panels side by side. */
const NARROW = 640;

/** Panels that lie on another one, and that one. */
const grounds = new WeakMap<HTMLElement, HTMLElement>();
const panelOf = (row: Element): HTMLElement | null => row.closest<HTMLElement>("[data-rv-overlay]");

const hasRoomBeside = (panel: HTMLElement): boolean => {
  const { left, right, width } = panel.getBoundingClientRect();
  return Math.max(left, innerWidth - right) >= width * 0.8;
};

/** Whether the submenu of `row` opens in the panel the row is in. */
function opensInside(row: HTMLElement): boolean {
  const panel = panelOf(row);
  if (!panel) return false;
  return grounds.has(panel) || matchMedia("(pointer: coarse)").matches || innerWidth < NARROW || !hasRoomBeside(panel);
}

export function drillIn(row: HTMLElement, isRootOpen: () => boolean): DrillInPlace | null {
  if (!opensInside(row)) return null;
  const parent = panelOf(row)!;
  // The panel that is seen: menus further in have no background.
  const ground = grounds.get(parent) ?? parent;
  const scale = scaleOf(parent);
  const strip = () => topOf(row, parent, scale) + row.offsetHeight;
  const highest = parseFloat(ground.style.maxHeight) || (innerHeight - ground.getBoundingClientRect().top) / scale;
  return {
    targetRect() {
      const { left, top } = parent.getBoundingClientRect();
      // In pixels of the styles, as the place is written: under a CSS `zoom` the submenu lies on its parent all the same.
      return new DOMRect(left / scale, top / scale, parent.offsetWidth, strip());
    },
    maxHeight: () => Math.max(row.offsetHeight, highest - (parent.offsetTop - ground.offsetTop) - strip()),
    motion: (panel) => attach(panel, { row, parent, ground, scale, strip, highest, isRootOpen }),
  };
}

/** Where the first row of the menu begins, below the edge of the panel. */
function topOf(row: HTMLElement, parent: HTMLElement, scale: number): number {
  const list = row.closest<HTMLElement>('[role="menu"], [role="listbox"]') ?? parent;
  const { paddingTop } = getComputedStyle(list);
  return (list.getBoundingClientRect().top - parent.getBoundingClientRect().top) / scale + list.clientTop + parseFloat(paddingTop);
}

/** A row that goes, and how much of it is seen at rest. */
type Other = { element: HTMLElement; opacity: number };

interface Place {
  row: HTMLElement;
  parent: HTMLElement;
  ground: HTMLElement;
  /** Pixels of the window for one of the styles. */
  scale: number;
  /** Height of what stays of the parent menu: its edge and the row. */
  strip: () => number;
  highest: number;
  isRootOpen: () => boolean;
}

/** The opening cuts off the lower border of a panel. A strip as high as its lower corners carries the same border and moves with the end. */
function edgeOf(ground: HTMLElement, lie: Box): HTMLElement | undefined {
  const { borderWidth, borderBottomWidth, borderStyle, borderColor, borderBottomLeftRadius, borderBottomRightRadius, zIndex } = getComputedStyle(ground);
  if (!parseFloat(borderBottomWidth)) return;
  /** Of a corner, in pixels; a share of the panel is at most half of it. */
  const high = (radius: string): number => (radius.includes("%") ? lie.height : parseFloat(radius.split(" ").at(-1)!));
  const height = Math.min(lie.height / 2, Math.max(parseFloat(borderBottomWidth), high(borderBottomLeftRadius), high(borderBottomRightRadius)));
  const edge = ground.ownerDocument.createElement("div");
  edge.setAttribute("aria-hidden", "true");
  edge.setAttribute("data-panel-edge", "");
  Object.assign(edge.style, {
    position: "absolute",
    pointerEvents: "none",
    borderWidth,
    borderStyle,
    borderColor,
    borderBottomLeftRadius,
    borderBottomRightRadius,
  });
  Object.assign(edge.style, { borderTopWidth: "0", zIndex });
  // A page may insist on `content-box`.
  edge.style.setProperty("box-sizing", "border-box", "important");
  put(edge, { ...lie, top: lie.top + lie.height - height, height });
  ground.after(edge);
  return edge;
}

function attach(panel: HTMLElement, { row, parent, ground, scale, strip, highest, isRootOpen }: Place): PanelMotionController {
  /** Until the submenu is gone. */
  const kept = borrowStyles();
  /** Until the motion is over. */
  const moving = borrowStyles();
  let others: Other[] = [];
  /** The panel that is seen, and the submenu on it: cut in the same place. */
  const frames = framesOf(ground);
  const inner = framesOf(panel, true);
  let shadow: HTMLElement | undefined;
  /** The lower border of the ground, where its opening ends. */
  let edge: HTMLElement | undefined;
  let state: "closed" | "opening" | "open" | "closing" = "closed";
  let running: Promise<void> = Promise.resolve();
  let arrive = (): void => {};
  /** From the place of the row in its menu to the top. */
  let rise = 0;
  /** Heights of the ground: with the parent menu, with the submenu. */
  let before = 0;
  let after = 0;
  let isUpwards = false;
  /** What the ground adds to the height it is given. */
  let edges = 0;
  /** Opacity the page gives the submenu. */
  let lit = 1;

  // Pressed while the menu was still on its way: it is there now.
  handleOf(ground)?.finish();
  grounds.set(panel, ground);
  kept.take(panel, ["width", "max-width", "min-width", "box-sizing", "background", "box-shadow", "border-color", "border-radius"]);
  const isAsWide = { width: px(parent.offsetWidth), maxWidth: "none", minWidth: "0", boxSizing: "border-box" };
  // Its border stays as empty room: the rows of both menus begin in the same line.
  Object.assign(panel.style, { ...isAsWide, background: "none", boxShadow: "none", borderColor: "transparent", borderRadius: "0" });

  const value = springValue(0, {
    precision: 0.005,
    pose: (at) => {
      const whole = Math.max(before, after);
      const hidden = whole - (before + (after - before) * at);
      const shift = isUpwards ? hidden : 0;
      const cut = { top: 0, right: 0, bottom: hidden, left: 0 };
      const lying = inner.pose(cut, 0, shift);
      // Attached to the row, wherever it is.
      Object.assign(lying[lying.length - 1]![1], { transform: `translateY(${px(shift - rise * (1 - at))})`, opacity: lit * ramp(at, 0.3, 0.5) });
      return [
        [row, { transform: `translateY(${px(rise * at)})` }],
        ...lying,
        ...others.map(({ element, opacity }): Styled => [element, { opacity: opacity * (1 - ramp(at, 0, 0.4)) }]),
        ...(shadow ? frames.pose(cut, 0, shift) : []),
        ...(shadow ? [[shadow, { transform: `translateY(${px(shift)}) scaleY(${((whole - hidden) / whole).toFixed(4)})` }] as Styled] : []),
        ...(edge ? [[edge, { transform: `translateY(${px(shift - hidden)})` }] as Styled] : []),
      ];
    },
  });

  const setHeight = (height: number): void => {
    ground.style.height = px(height - edges);
    // A panel above its button grows upwards, and the submenu with it.
    const off = (parent.getBoundingClientRect().top - panel.getBoundingClientRect().top) / scale + strip() + shiftNow();
    if (Math.abs(off) > 0.5) panel.style.top = px(parseFloat(panel.style.top) + off);
  };
  const shiftNow = (): number => new DOMMatrixReadOnly(getComputedStyle(panel).transform).f;

  const measure = (): void => {
    kept.take(ground, ["height", "overflow", "box-sizing"]);
    kept.take(row, ["transform", "position", "z-index"]);
    // Now, not when it is attached: the submenu itself lies in the menu until its portal has moved it.
    others = wordsOf(parent, [row]).map((element) => ({ element, opacity: Number(getComputedStyle(element).opacity) }));
    for (const { element } of others) kept.take(element, ["opacity"]);
    ground.style.overflow = "hidden";
    ground.style.boxSizing = "border-box";
    before = ground.offsetHeight;
    // A page may insist on `content-box`: then edges come on top.
    const { boxSizing, height } = getComputedStyle(ground);
    edges = boxSizing === "content-box" ? before - parseFloat(height) : 0;
    lit = Number(getComputedStyle(panel).opacity);
    const extra = panel.offsetWidth - parent.offsetWidth;
    if (Math.abs(extra) > 1) panel.style.width = px(parent.offsetWidth - extra);
    isUpwards = ground.style.top === "" || ground.style.top === "auto";
    fit();
  };
  /** The height with the submenu, as it is now. */
  const fit = (): void => {
    const height = strip() + panel.offsetHeight;
    after = Math.min(highest, parent.offsetTop - ground.offsetTop + height);
    // A menu further in makes the ones it lies in as high as itself.
    if (parent !== ground) {
      kept.take(parent, ["height", "max-height", "box-sizing"]);
      parent.style.boxSizing = "border-box";
      parent.style.height = px(height);
      parent.style.maxHeight = "none";
    }
  };

  const follower: Follower = {
    panel,
    settle() {
      if (state !== "opening" && state !== "closing") return;
      value.set(1);
      rest(true);
    },
    onReturn: () => void leave?.(),
  };
  /** Set while the whole menu closes: only this level goes when it is opened again. */
  let leave: (() => void) | undefined;

  const rest = (isOpen: boolean): void => {
    shadow?.remove();
    edge?.remove();
    shadow = edge = undefined;
    frames.off();
    inner.off();
    moving.giveBack();
    state = isOpen ? "open" : "closed";
    if (isOpen) {
      // The panel is moved by whoever moves the ground now.
      Object.assign(panel.style, { transform: "", opacity: "" });
      fit();
      setHeight(after);
    } else restore();
    arrive();
  };
  const restore = (): void => {
    kept.giveBack();
    for (const { element } of others) element.inert = false;
    delete row.dataset.drilled;
    delete ground.dataset.drilledIn;
    handleOf(ground)?.followers.delete(follower);
  };

  const go = (to: 0 | 1, velocity = value.velocity()): Promise<void> => {
    value.stop();
    arrive();
    state = to ? "opening" : "closing";
    panel.inert = !to;
    return new Promise((resolve) => {
      arrive = resolve;
      if (!shadow) {
        for (const element of [ground, panel]) {
          moving.take(element, ["transform", "pointer-events"]);
          element.style.pointerEvents = "auto";
        }
        const whole = Math.max(before, after);
        setHeight(whole);
        shadow = shadowOf(ground, frames.outer);
        shadow.style.opacity = getComputedStyle(ground).opacity;
        const lie = frames.lie();
        put(shadow, lie);
        const cut = { top: 0, right: 0, bottom: whole - Math.min(before, after), left: 0 };
        const { borderRadius } = getComputedStyle(ground);
        for (const each of [frames, inner]) each.place(lie, cut, borderRadius);
        edge = edgeOf(ground, lie);
      }
      value.to(to, { velocity, ...(to ? GOING : RETURNING), onRest: () => rest(to === 1) });
      if (!to || !reducesMotion()) return;
      // It is there at once, under the finger that opened it: the click of that touch must not choose a row.
      panel.style.pointerEvents = "none";
      panel.animate([{ opacity: 0 }, { opacity: lit }], { duration: 100 }).onfinish = () => (panel.style.pointerEvents = "");
    });
  };

  return {
    open() {
      if (state === "opening" || state === "open") return running;
      if (state === "closed") {
        measure();
        rise = topOf(row, parent, scale) - (row.getBoundingClientRect().top - parent.getBoundingClientRect().top) / scale;
        handleOf(ground)?.followers.add(follower);
      }
      for (const { element } of others) element.inert = true;
      row.dataset.drilled = "";
      ground.dataset.drilledIn = "";
      return (running = go(1));
    },
    close() {
      if (state === "closing") return running;
      // Stopped at once: whoever waits for the end of the exit looks at the animations now, and must not wait for one that is cancelled later.
      const velocity = value.velocity();
      value.stop();
      // Whether the whole menu closes is known when all of it has been told.
      return (running = Promise.resolve().then(() => {
        if (isRootOpen()) {
          // It leads into the submenu again: an arrow turns while the row goes back.
          delete row.dataset.drilled;
          return go(0, velocity);
        }
        // Everything goes together, and is taken away with the panel it lies on.
        return new Promise<void>((resolve) => {
          leave = () => {
            leave = undefined;
            void go(0).then(resolve);
          };
        });
      }));
    },
    update() {
      // Another font, longer words: the panel is as high as what is in it now.
      if (state !== "open" || !ground.isConnected) return;
      const was = after;
      fit();
      if (Math.abs(after - was) > 0.5) setHeight(after);
    },
    destroy() {
      value.stop();
      shadow?.remove();
      edge?.remove();
      if (shadow) frames.off();
      moving.giveBack();
      restore();
      inner.remove();
      grounds.delete(panel);
      arrive();
    },
  };
}
