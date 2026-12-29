// `attachTabsMotion`: one mark moves, everything else hangs on it. The mark glides to the chosen tab, the old content leaves against the
// direction and is gone before the new one can be read, a finger pulls the next content in and the mark goes the same share of its way.
// Spec: docs/design/specs/2026-12-24-tabs-pages-design.md.
//
// - Panels are the real ones: the one that is left stays in the document while it is to be seen (`inert`, without id and role, over the new
//   one), the one a finger pulls in is rendered when the finger asks for it. Focus, forms and scroll of a panel that stays mounted are its own.
//   At rest there is one panel and no inline style.
// - `change` comes right before the tabs change: the page is read as it is painted. What is new is read a microtask later, before the next
//   frame.
// - `transform`, `translate` and `opacity` only, played by the browser; see `motion-room.ts` for the one exception.
import { untrack } from "@rivetjs/reactivity";
import { attachDrag, clamp, directionOf, pairValue, reducesMotion, springValue, type Gesture, type PairValue, type Pose } from "../gestures/index.tsx";
import type { Key } from "../_adapters/collection.ts";
import { selectTab } from "../state/tabs.ts";
import { loan } from "../selection-mark/lend.ts";
import { scaleOf } from "../selection-mark/look.ts";
import { selectionMark } from "../selection-mark/mark.ts";
import { attachPull } from "../selection-mark/pull.ts";
import { TAB, isTabSelected, tabId, tabPanelId } from "./behaviour.ts";
import { room as roomOf } from "./motion-room.ts";
import type { MovingTabs, TabsMotion } from "./motion-types.ts";

export type { AttachTabsMotion, MovingTabs, TabsMotion } from "./motion-types.ts";

export interface TabsMotionOptions {
  /** Everything changes at once and no hand moves anything. Read when something moves. */
  readonly isDisabled?: boolean;
  /** A finger on the content pulls the next one in. Read at every touch. @default true */
  readonly isSwipeable?: boolean;
  /** Selector of the indicator inside a tab. @default ".rv-SelectionIndicator" */
  readonly indicator?: string;
}

/** Critically damped, looks finished after 260 ms. */
const PACE = 24;
const spring = (pace: number) => ({ stiffness: pace * pace, damping: 2 * pace });
const SPRING = spring(PACE);
/** The new content starts below nothing, so it is to be read 60 ms after the mark set off; the old one is gone by then. */
const COME = spring(26);
const LEAVE = spring(42);
const WAY = 16;
const HIDDEN = -110;
const GONE = -80;
/** Faster than this, in px per second, a finger throws the content on. */
const FLICK = 250;
/** Past the last panel the content follows this much. */
const PULL = 0.3;

interface Shown {
  element: HTMLElement;
  /** Height of the tabs with this panel in its place. */
  full: number;
}

/** Contents side by side: the chosen one, and the one a finger pulls in or that is still leaving. */
interface Strip {
  chosen: Shown;
  other?: Shown & { side: 1 | -1; key: Key };
  step: number;
  direction: 1 | -1;
  mark?: ((share: number) => ReturnType<Pose>) | undefined;
}

/** Not `offsetHeight`, which is rounded: what follows would jump by the rest at the end. */
const heightOf = (element: HTMLElement): number => element.getBoundingClientRect().height / scaleOf(element);
const signOf = (value: number): 1 | -1 => (value < 0 ? -1 : 1);

/** The finger lies on something that goes sideways itself, or on something that says it keeps the finger. */
function isTaken(target: Element, panel: HTMLElement, root: HTMLElement): boolean {
  for (let element: Element | null = target; element; element = element.parentElement) {
    if (element.matches("[role=slider], [data-draggable=true][data-orientation=horizontal], [data-card-deck], [data-swipe-actions], [data-swipe-reply]"))
      return true;
    const style = getComputedStyle(element);
    if (element.scrollWidth > element.clientWidth + 1 && /auto|scroll/.test(style.overflowX)) return true;
    const isInside = panel.contains(element) && element !== panel;
    if (isInside && /none|pan-y|pan-up|pan-down/.test(style.touchAction) && !/pan-x/.test(style.touchAction)) return true;
  }
  const selection = root.ownerDocument.getSelection();
  return !!selection && !selection.isCollapsed && root.contains(selection.anchorNode);
}

export function attachTabsMotion(tabs: MovingTabs, options: TabsMotionOptions = {}): TabsMotion {
  const { state, beside } = tabs;
  const panels = new Map<string, () => HTMLElement | null | undefined>();
  /** Panels on their way: place in px and how much of them is to be seen, in percent. */
  const panes = new Map<HTMLElement, PairValue>();
  const styles = loan();
  const roomStyles = loan();
  const room = roomOf(() => tabs.root()!, roomStyles);
  let was = untrack(state.selectedKey);
  let strip: Strip | undefined;
  /** Height of the tabs with the chosen panel, while something moves. */
  let full: number | undefined;
  let change:
    | { old: Shown | undefined; height: number; top: number; direction: number; canMove: boolean; turn?: { value: number; velocity: number; side: 1 | -1 } }
    | undefined;
  let drag: { from: number; low: number; high: number; scale: number } | undefined;
  let isHeld = false;
  let thrown: number | undefined;
  let gestures: Gesture[] = [];
  let isGone = false;

  const root = (): HTMLElement => tabs.root()!;
  const listOf = (): HTMLElement | null => tabs.root()?.ownerDocument.getElementById(`${state.id}-tablist`) ?? null;
  const isVertical = (): boolean => root().getAttribute("data-orientation") === "vertical";
  const mark = selectionMark({
    list: listOf,
    items: TAB,
    indicator: options.indicator ?? ".rv-SelectionIndicator",
    axis: () => (isVertical() ? "y" : "x"),
  });
  const isOn = (): boolean => {
    const element = tabs.root();
    return (
      !options.isDisabled &&
      !!element &&
      element.offsetWidth > 0 &&
      typeof element.animate === "function" &&
      !element.ownerDocument.hidden &&
      element.checkVisibility?.({ visibilityProperty: true }) !== false
    );
  };
  const byId = (id: string): HTMLElement | null => root().ownerDocument.getElementById(id);
  const panelOf = (key: Key | null): HTMLElement | undefined => {
    if (key == null) return undefined;
    const element = panels.get(String(key))?.();
    return element?.isConnected ? element : (byId(tabPanelId(state, key)) ?? undefined);
  };
  const tabOf = (key: Key | null): HTMLElement | null => (key == null ? null : byId(tabId(state, key)));
  const tabsOf = (): HTMLElement[] => [...(listOf()?.querySelectorAll<HTMLElement>(TAB) ?? [])];
  const keyOf = (tab: HTMLElement): Key => (tab.dataset["keyType"] === "number" ? Number(tab.dataset["key"]) : tab.dataset["key"]!);

  /* ---- Panels. */
  const paneOf = (element: HTMLElement, start: readonly [number, number]): PairValue => {
    let pane = panes.get(element);
    if (!pane) {
      const isY = isVertical();
      pane = pairValue(start, {
        pose: (way, seen) => [[element, { transform: isY ? `translateY(${way}px)` : `translateX(${way}px)`, opacity: clamp(seen / 100, 0, 1) }]],
        precision: () => 1,
      });
      panes.set(element, pane);
      styles.lend(element, { transform: "", opacity: "" });
      pane.set(...start);
    }
    return pane;
  };
  /** Out of the layout, exactly where it is, or in the place of `like`. */
  const takeOut = (element: HTMLElement, like?: HTMLElement): void => {
    const scale = scaleOf(root());
    // From the tabs, not from the screen: in a centred box the tabs themselves move when the panel leaves the layout.
    const placeOf = (one: HTMLElement) => {
      const [{ left, top, width, height }, from] = [one.getBoundingClientRect(), root().getBoundingClientRect()];
      return { left: left - from.left, top: top - from.top, width, height };
    };
    const box = placeOf(like ?? element);
    const { display, visibility } = getComputedStyle(element);
    styles.lend(root(), { position: getComputedStyle(root()).position === "static" ? "relative" : root().style.position });
    styles.lend(element, {
      position: "absolute",
      margin: "0",
      left: "0",
      top: "0",
      right: "auto",
      width: `${box.width / scale}px`,
      "min-width": "0",
      "max-width": "none",
      ...(like ? {} : { height: `${box.height / scale}px` }),
      "box-sizing": "border-box",
      ...(display === "none" ? { display: "block" } : {}),
      ...(visibility === "hidden" ? { visibility: "visible" } : {}),
    });
    const now = placeOf(element);
    styles.lend(element, { left: `${(box.left - now.left) / scale}px`, top: `${(box.top - now.top) / scale}px` });
  };

  /** Content that sets off at the very edge of a scroller would give it something to scroll to. Only then: a cut takes shadows too. */
  const keepIn = (): void => {
    const isY = isVertical();
    const across = isY ? "overflow-y" : "overflow-x";
    if (getComputedStyle(root()).getPropertyValue(across) !== "visible") return;
    const { documentElement } = root().ownerDocument;
    let scroller = root().parentElement!;
    while (scroller !== documentElement && !/auto|scroll/.test(getComputedStyle(scroller).getPropertyValue(across))) scroller = scroller.parentElement!;
    const box = root().getBoundingClientRect();
    const view = scroller === documentElement ? { left: 0, top: 0 } : scroller.getBoundingClientRect();
    const scale = scaleOf(root());
    const left = view.left + scroller.clientLeft * scale;
    const isBack = !isY && getComputedStyle(scroller).direction === "rtl";
    // Its contents may be longer than it is already, so its own end counts, scrolled or not.
    const end = isY ? view.top + (scroller.clientTop + scroller.clientHeight) * scale : left + scroller.clientWidth * scale;
    const isPast = isBack ? box.left - WAY * scale < left : (isY ? box.bottom : box.right) + WAY * scale > end;
    if (isPast) styles.lend(root(), { [across]: "clip" });
  };

  /** At rest: one panel, nothing of ours. */
  const rest = (): void => {
    for (const pane of panes.values()) pane.stop();
    line.stop();
    if (strip) mark.end();
    panes.clear();
    strip = undefined;
    drag = undefined;
    isHeld = false;
    full = undefined;
    room.end();
    if (untrack(beside) !== null) beside.set(null);
    roomStyles.giveBack();
    styles.giveBack();
  };
  const settled = (): void => {
    if (!change && !strip && !room.isMoving && ![...panes.values()].some((pane) => pane.isMoving)) rest();
  };

  /* ---- The strip. Its value is how far the content is from its place, in px. */
  const shareAt = (value: number): number => (strip?.other ? clamp((value * strip.other.side) / strip.step, 0, 1) : 0);
  const heightAt = (value: number): number => {
    const { chosen, other } = strip!;
    return chosen.full + (other ? (other.full - chosen.full) * shareAt(value) : 0);
  };
  const line = springValue(0, {
    pose(value) {
      if (!strip) return [];
      const { chosen, other, step, direction } = strip;
      const at = (way: number) => ({ transform: `translateX(${direction * way}px)` });
      return [
        [chosen.element, at(-value)],
        ...(other ? [[other.element, at(other.side * step - value)] as const] : []),
        ...room.pose(heightAt(value)),
        ...(strip.mark?.(shareAt(value)) ?? []),
      ];
    },
  });
  /** The two contents lie side by side. Nothing of the room may be on them. */
  const layStrip = (isReal?: boolean): void => {
    const { chosen, other } = strip!;
    if (getComputedStyle(root()).overflowX === "visible") styles.lend(root(), { "overflow-x": "clip" });
    styles.lend(chosen.element, { transform: "" });
    if (other) {
      takeOut(other.element, chosen.element);
      styles.lend(other.element, { transform: "" });
    }
    room.lay(chosen, other ? [other] : [], isReal);
  };
  const settle = (velocity = line.velocity()): void => {
    // No faster than what stops in its place: past it there may be nothing to show.
    const limit = PACE * Math.abs(line.get());
    line.to(0, { ...SPRING, velocity: clamp(velocity, -limit, limit), onRest: rest });
  };

  /** The list shows the chosen tab in its middle, as far as it can. */
  const reveal = (tab: HTMLElement): void => {
    const isY = isVertical();
    for (let element = tab.parentElement; element && element !== root().parentElement; element = element.parentElement) {
      const [all, seen] = isY ? [element.scrollHeight, element.clientHeight] : [element.scrollWidth, element.clientWidth];
      const style = getComputedStyle(element);
      if (all <= seen + 1 || !/auto|scroll|hidden/.test(isY ? style.overflowY : style.overflowX)) continue;
      const [box, view] = [tab.getBoundingClientRect(), element.getBoundingClientRect()];
      const way = isY ? (box.top + box.bottom - view.top - view.bottom) / 2 : (box.left + box.right - view.left - view.right) / 2;
      return element.scrollBy({ [isY ? "top" : "left"]: way / scaleOf(element), behavior: reducesMotion() ? "auto" : "smooth" });
    }
  };

  /* ---- Another tab is chosen. First the page as it is painted. */
  const before = (key: Key | null): void => {
    const canMove = isOn();
    if (!canMove || reducesMotion()) {
      thrown = undefined;
      rest();
      mark.end();
      change = { old: undefined, height: 0, top: 0, direction: 0, canMove };
      return;
    }
    const next = panelOf(key);
    // Panels that are to be seen all the time, chosen or not, are not ours to move.
    const isAlways = !!next && !panes.has(next) && strip?.other?.element !== next && next.checkVisibility?.() !== false;
    const element = isAlways ? undefined : panelOf(was);
    const list = tabsOf();
    const order = signOf(list.indexOf(tabOf(key)!) - list.indexOf(tabOf(was)!));
    // Values are read by the clock, places from the last picture: the page is put where the clock is, or labels go the difference.
    const reached = !strip && room.isMoving ? room.get() : undefined;
    if (reached !== undefined) room.set(reached);
    const top = root().getBoundingClientRect().top;
    const natural = full ?? heightOf(root());
    const old = element && { element, full: natural };
    if (strip && thrown !== undefined && old) {
      const side = strip.other?.side ?? 1;
      const value = line.get();
      line.stop();
      mark.share(shareAt(value));
      change = { old, height: heightAt(value), top, direction: 0, canMove, turn: { value: value - side * strip.step, velocity: thrown, side } };
      thrown = undefined;
      beside.set(was);
      return;
    }
    thrown = undefined;
    const height = strip ? heightAt(line.get()) : (reached ?? natural);
    if (strip) {
      // A press while the contents are still sliding: they go on from where they are.
      const value = line.get();
      const { chosen, other, step, direction } = strip;
      line.stop();
      mark.share(shareAt(value));
      strip = undefined;
      drag = undefined;
      isHeld = false;
      paneOf(chosen.element, [-direction * value, 100]);
      if (other) paneOf(other.element, [direction * (other.side * step - value), 100]);
    }
    mark.note();
    const direction = order * (isVertical() ? 1 : directionOf(root()));
    change = { old, height, top, direction, canMove };
    if (!old) return;
    // It has to move before it stops being the chosen one: that keeps it in the document.
    takeOut(old.element);
    keepIn();
    leave(old.element, direction);
    for (const pane of panes.keys()) if (pane !== next && pane !== old.element) leave(pane, direction);
  };
  function leave(element: HTMLElement, direction: number): void {
    paneOf(element, [0, 100]).to([-WAY * direction, GONE], { ...LEAVE, velocity: [0, 0], onRest: settled });
  }

  /** Now the new page, and off it goes. */
  const go = (): void => {
    const now = change;
    change = undefined;
    if (!now || isGone || !tabs.root()?.isConnected) return;
    const key = untrack(state.selectedKey);
    const element = panelOf(key);
    const tab = tabOf(key);
    if (!now.canMove || reducesMotion()) {
      if (!now.canMove) return;
      if (tab) reveal(tab);
      element?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
      return;
    }
    if (tab) reveal(tab);
    const { old, turn } = now;
    if (!element || !old || old.element.parentElement !== element.parentElement) {
      if (old || !element) rest();
      if (!turn) mark.go();
      return;
    }
    room.end();
    roomStyles.giveBack();
    const seen = panes.get(element)?.get();
    // In its place again, whatever it was before.
    styles.giveBack(element);
    full = heightOf(root());
    const isReal = Math.abs(root().getBoundingClientRect().top - now.top) > 1 || undefined;
    if (turn) {
      panes.clear();
      strip = {
        chosen: { element, full },
        other: { ...old, side: turn.side === 1 ? -1 : 1, key: untrack(beside)! },
        step: strip!.step,
        direction: strip!.direction,
        mark: mark.hold(tabOf(untrack(beside))),
      };
      layStrip(isReal);
      drag = undefined;
      line.set(turn.value);
      settle(turn.velocity);
      return;
    }
    if (element === old.element) {
      mark.go();
      return settled();
    }
    // First of all: it looks what is below the panel, which must not have set off yet.
    room.lay(
      { element, full },
      [...panes.keys()].filter((pane) => pane !== element).map((pane) => ({ element: pane, full: old.full })),
      isReal,
    );
    if (seen) styles.lend(element, { transform: "", opacity: "" });
    paneOf(element, [WAY * now.direction, HIDDEN]).to([0, 100], { ...COME, velocity: [0, 0], onRest: settled });
    if (Math.abs(now.height - full) > 0.5) {
      room.set(now.height);
      room.to(full, { ...SPRING, onRest: settled });
    }
    // The tabs stand where they have been painted again.
    mark.go();
  };

  /* ---- The finger on the content. */
  const nextTab = (side: 1 | -1): HTMLElement | undefined => {
    const list = tabsOf();
    let index = list.findIndex((tab) => isTabSelected(state, keyOf(tab)));
    if (index < 0) return undefined;
    do index += side;
    while (list[index]?.matches('[aria-disabled="true"]'));
    return list[index];
  };
  /** Renders the content a finger is about to pull in. The way to it, or `0`. */
  const ask = (side: 1 | -1): number => {
    if (strip!.other?.side === side) return strip!.step;
    const tab = nextTab(side);
    if (!tab) return 0;
    const key = keyOf(tab);
    beside.set(key);
    const element = panelOf(key);
    if (!element) return 0;
    const { chosen } = strip!;
    room.end();
    roomStyles.giveBack();
    delete strip!.other;
    takeOut(element, chosen.element);
    strip!.other = { element, full: chosen.full - heightOf(chosen.element) + heightOf(element), side, key };
    strip!.mark = mark.hold(tab);
    layStrip();
    return strip!.step;
  };
  const release = (): void => {
    removeEventListener("pointerup", release);
    removeEventListener("pointercancel", release);
    if (isHeld && !drag && strip) settle(0);
    isHeld = false;
  };
  const swipe = (element: HTMLElement): Gesture =>
    attachDrag(element, {
      axis: "x",
      canStart(event) {
        if (event.pointerType === "mouse" || options.isSwipeable === false || !isOn() || change || isVertical()) return false;
        const target = event.target as Element;
        const panel = panelOf(untrack(state.selectedKey));
        if (!panel || listOf()?.contains(target)) return false;
        if (strip) {
          isHeld = true;
          line.stop();
          addEventListener("pointerup", release);
          addEventListener("pointercancel", release);
          return true;
        }
        return panel.contains(target) && !tabsOf().some((tab) => tab.hasAttribute("href")) && !isTaken(target, panel, element);
      },
      onStart() {
        isHeld = false;
        if (!strip) {
          rest();
          mark.end();
          const panel = panelOf(untrack(state.selectedKey));
          if (!panel) return;
          full = heightOf(element);
          strip = { chosen: { element: panel, full }, step: panel.parentElement!.clientWidth, direction: directionOf(element) };
          layStrip();
        }
        const from = line.get();
        // One panel from where it was caught.
        const near = Math.round(from / strip.step);
        drag = { from, low: near > 0 ? 0 : -1, high: near < 0 ? 0 : 1, scale: scaleOf(element) };
      },
      onMove({ x }) {
        if (!drag || !strip) return;
        const value = drag.from - (strip.direction * x) / drag.scale;
        const side = signOf(value);
        const end = value && (side > 0 ? drag.high : -drag.low) ? ask(side) : 0;
        const way = Math.abs(value);
        const at = side * (way > end ? end + (way - end) * PULL : way);
        line.set(at);
        mark.share(shareAt(at));
      },
      onEnd({ vx, isCancelled }) {
        if (!drag || !strip) return;
        const velocity = (-strip.direction * vx) / drag.scale;
        const value = line.get();
        const side = signOf(value);
        const end = isCancelled || !value ? 0 : (side > 0 ? drag.high : -drag.low) && ask(side);
        const isOver = Math.abs(vx) > FLICK ? velocity * side > 0 : Math.abs(value) > end / 2;
        drag = undefined;
        if (!end || !isOver) return settle(velocity);
        thrown = velocity;
        selectTab(state, strip.other!.key);
        // The app may have kept its tab.
        requestAnimationFrame(() => {
          if (thrown === undefined || isGone) return;
          thrown = undefined;
          if (strip && !drag) settle(0);
        });
      },
    });

  return {
    attach(element) {
      for (const gesture of gestures) gesture.destroy();
      gestures = [swipe(element), attachPull(element, listOf, mark, { items: TAB, canPull: () => isOn() && !isVertical() })];
    },
    change(key) {
      if (isGone || key === was) return;
      if (!change && tabs.root()?.isConnected) {
        before(key);
        queueMicrotask(go);
      }
      was = key;
    },
    panel(key, element) {
      panels.set(String(key), element);
    },
    press(event) {
      for (const gesture of gestures) gesture.press(event);
    },
    destroy() {
      isGone = true;
      for (const gesture of gestures) gesture.destroy();
      if (tabs.root()) rest();
      mark.end();
    },
  };
}
