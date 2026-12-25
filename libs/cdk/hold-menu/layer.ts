// What a hold menu and a hold fan share: the trigger (hold, click, right click, keys), the layer with the actions on top of the
// page, one marked action, focus in and back, and every way out. How it looks and moves comes from a `HoldLook`.
//
// Trigger: any element, `[data-hold-trigger]`. Layer, on the overlay layer of the page:
//   [data-hold-layer] (`data-open`, `data-marking`)
//     [data-hold-backdrop]
//     [data-hold-menu] role=menu, tabindex=-1 > [data-hold-item] role=menuitem (`data-marked`)
import { attachHold, reducesMotion, tick, type Gesture } from "../gestures/index.tsx";
import { ariaHideOutside } from "../overlay/aria-hide-outside.ts";

export interface HoldPoint {
  x: number;
  y: number;
}

export interface HoldMenuOptions {
  isDisabled?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /**
   * `true`: the layer is needed soon (the finger rests on the trigger); render it and hand it over with `place`. `false`: it has
   * closed; take it away.
   */
  onRender?: (isNeeded: boolean) => void;
  onOpenChange?: (isOpen: boolean) => void;
}

export interface HoldController extends Gesture {
  readonly isOpen: boolean;
  /** The layer is on the page (`undefined`: it is gone). Before or after `open`. */
  place(layer: HTMLElement | undefined): void;
  /** Opens with the keyboard on the first action. `point`: where the finger would be, the middle of the trigger if left out. */
  open(point?: HoldPoint): void;
  close(): void;
  /**
   * Runs an action: closes, then `run`. With `isDismissing` the lifted element disappears first, then `run` removes the trigger from
   * the data. A trigger that is still there after that comes back.
   */
  act(item: HTMLElement, run: () => void, options?: { isDismissing?: boolean }): void;
  /** A click on the trigger. Pass it on when a click has no other meaning: keyboards and screen readers open the menu with it. */
  click(event: MouseEvent): void;
  /** A `keydown` on the trigger: the context menu key and Shift + F10. */
  key(event: KeyboardEvent): void;
  /** A `contextmenu` on the trigger. */
  menu(event: MouseEvent): void;
}

export interface HoldParts {
  trigger: HTMLElement;
  layer: HTMLElement;
  menu: HTMLElement;
  items: HTMLElement[];
  mark(item: HTMLElement | undefined): void;
}

/** One look, used for one opening after another. */
export interface HoldLook {
  delay: number;
  onPress?(point: HoldPoint, layer: HTMLElement | undefined): void;
  /** The finger left before the hold, or the hold is over. */
  onRelease?(): void;
  show(parts: HoldParts, point: HoldPoint): void;
  /** The finger moves while the layer is open. Marks the action under it. */
  move(parts: HoldParts, point: HoldPoint, from: HoldPoint): void;
  /** The marked action changed. */
  onMark?(item: HTMLElement | undefined): void;
  /** The finger left without an action. `true`: close. */
  letGo(parts: HoldParts, hasMoved: boolean): boolean;
  /** Everything goes back to where it came from. Calls `done` at rest. */
  hide(parts: HoldParts, picked: HTMLElement | undefined, done: () => void): void;
  /** The lifted element disappears. */
  dismiss?(parts: HoldParts): Promise<void>;
  /** The trigger is still there after a dismissal. */
  comeBack?(parts: HoldParts): void;
  /** Stop at once, leave nothing behind. */
  reset(): void;
}

/** The layer is rendered this long after the finger landed: a tap or the start of a scroll renders nothing. */
const RENDER_AFTER = 90;
const GONE_WITHIN = 400;
export const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";

const controllers = new WeakMap<HTMLElement, HoldController>();
/** One open layer per page. */
let opened: HoldController | undefined;

/** Resolves once the transitions in `layer` have ended. */
export const settled = (layer: HTMLElement): Promise<unknown> =>
  Promise.allSettled(layer.getAnimations({ subtree: true }).map((animation) => animation.finished));

/** `true` once `element` has left the document, `false` when it is still there after a while. */
const hasLeft = (element: HTMLElement): Promise<boolean> =>
  new Promise((resolve) => {
    const start = performance.now();
    const look = (): void => {
      if (!element.isConnected) resolve(true);
      else if (performance.now() - start > GONE_WITHIN) resolve(false);
      else requestAnimationFrame(look);
    };
    look();
  });

/** The list item around a trigger, or the trigger. */
const itemOf = (trigger: HTMLElement): HTMLElement => trigger.closest<HTMLElement>("li, [role=listitem]") ?? trigger;

/** The neighbours slide from where they were to where they are now. */
const closeGap = (places: (readonly [HTMLElement, DOMRect])[]): void => {
  if (reducesMotion()) return;
  for (const [item, before] of places) {
    const now = item.getBoundingClientRect();
    const x = before.left - now.left;
    const y = before.top - now.top;
    if (item.isConnected && (x || y)) item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 300, easing: FLUID });
  }
};

export function attachHoldLayer(trigger: HTMLElement, options: HoldMenuOptions, look: HoldLook): HoldController {
  const existing = controllers.get(trigger);
  if (existing) return existing;
  const page = trigger.ownerDocument;

  let phase: "idle" | "open" | "closing" = "idle";
  let layer: HTMLElement | undefined;
  let parts: HoldParts | undefined;
  let from: HoldPoint = { x: 0, y: 0 };
  let isPressed = false;
  let isNeeded = false;
  let isKeyboard = false;
  let isLeaving = false;
  /** Counts the openings. */
  let turn = 0;
  let marked: HTMLElement | undefined;
  let typed = "";
  let typing: ReturnType<typeof setTimeout> | undefined;
  let rendering: ReturnType<typeof setTimeout> | undefined;
  let release: (() => void)[] = [];

  const feel = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  const need = (next: boolean): void => {
    clearTimeout(rendering);
    if (next === isNeeded) return;
    isNeeded = next;
    options.onRender?.(next);
  };
  const mark = (item: HTMLElement | undefined): void => {
    if (item === marked) return;
    marked?.removeAttribute("data-marked");
    marked = item;
    item?.setAttribute("data-marked", "");
    layer?.toggleAttribute("data-marking", item !== undefined);
    look.onMark?.(item);
    if (item && isPressed) feel(6);
  };
  const isUsable = (item: HTMLElement): boolean => !item.matches(":disabled, [aria-disabled=true]");
  const focusItem = (item: HTMLElement | undefined): void => item?.focus({ preventScroll: true });
  const actionOf = (target: EventTarget | null): HTMLElement | undefined =>
    (target instanceof Element && target.closest<HTMLElement>("[data-hold-item]")) || undefined;
  /** The keyboard and a screen reader mark by focus. */
  const onFocus = (event: FocusEvent): void => mark(actionOf(event.target));

  const onKey = (event: KeyboardEvent): void => {
    if (!parts) return;
    isKeyboard = true;
    const items = parts.items.filter(isUsable);
    const at = items.indexOf(page.activeElement as HTMLElement);
    const step = (by: number): void => focusItem(items[(at + by + items.length) % items.length]);
    if (event.key === "Escape") close();
    // A menu is one stop: Tab leaves it.
    else if (event.key === "Tab") close();
    else if (event.key === "ArrowDown" || event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") at < 0 ? focusItem(items.at(-1)) : step(-1);
    else if (event.key === "Home" || event.key === "PageUp") focusItem(items[0]);
    else if (event.key === "End" || event.key === "PageDown") focusItem(items.at(-1));
    else if (event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey && !event.altKey) {
      clearTimeout(typing);
      typed += event.key.toLowerCase();
      typing = setTimeout(() => (typed = ""), 600);
      const start = typed.length > 1 ? Math.max(0, at) : at + 1;
      const found = [...items.slice(start), ...items.slice(0, start)].find((item) => nameOf(item).toLowerCase().startsWith(typed));
      if (found) focusItem(found);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const isInMenu = (target: EventTarget | null): boolean => target instanceof Element && target.closest("[data-hold-menu]") !== null;
  const onDown = (event: PointerEvent): void => {
    if (event.isPrimary && !isInMenu(event.target)) close();
  };
  /** Under the layer nothing scrolls, and a press on the backdrop does not move the focus. */
  const still = (event: Event): void => {
    if (!isInMenu(event.target)) event.preventDefault();
  };

  const show = (): void => {
    if (!layer || phase !== "open") return;
    const menu = layer.querySelector<HTMLElement>("[data-hold-menu]");
    if (!menu) return;
    parts = { trigger, layer, menu, items: [...menu.querySelectorAll<HTMLElement>("[data-hold-item]")], mark };
    layer.style.pointerEvents = "auto";
    look.show(parts, from);
    layer.setAttribute("data-open", "");
    layer.addEventListener("focusin", onFocus);
    if (isKeyboard) focusItem(parts.items.find(isUsable));
    else focusQuietly(menu);
    const view = page.defaultView!;
    const own = layer;
    page.addEventListener("keydown", onKey, true);
    page.addEventListener("pointerdown", onDown, true);
    view.addEventListener("resize", close);
    own.addEventListener("wheel", still, { passive: false });
    own.addEventListener("mousedown", still);
    release = [
      ariaHideOutside([own]),
      () => {
        page.removeEventListener("keydown", onKey, true);
        page.removeEventListener("pointerdown", onDown, true);
        view.removeEventListener("resize", close);
        own.removeEventListener("focusin", onFocus);
        own.removeEventListener("wheel", still);
        own.removeEventListener("mousedown", still);
      },
    ];
  };
  const openAt = (point: HoldPoint, withKeyboard: boolean): void => {
    if (options.isDisabled || isLeaving || phase === "open") return;
    // Opened again while it was closing.
    if (phase === "closing") look.reset();
    if (opened !== self) opened?.close();
    opened = self;
    phase = "open";
    turn++;
    from = point;
    isKeyboard = withKeyboard;
    feel(18);
    need(true);
    options.onOpenChange?.(true);
    show();
  };

  /** After a finger no focus ring appears. */
  const focusQuietly = (element: HTMLElement | undefined): void => {
    const how: FocusOptions & { focusVisible?: boolean } = { preventScroll: true };
    if (!isKeyboard) how.focusVisible = false;
    element?.focus(how);
  };
  /** Takes the layer off the page's hands; the look still has to go back. */
  const leave = (): HoldParts | undefined => {
    phase = "closing";
    if (opened === self) opened = undefined;
    for (const stop of release.splice(0)) stop();
    const last = parts;
    parts = undefined;
    if (layer) {
      if (layer.contains(page.activeElement) || page.activeElement === page.body) focusQuietly(trigger);
      layer.removeAttribute("data-open");
      layer.style.pointerEvents = "none";
    }
    options.onOpenChange?.(false);
    return last;
  };
  /** Called when everything is back in its place, unless it was opened again on the way. */
  const rest = (closing: number): void => {
    if (phase !== "closing" || closing !== turn) return;
    phase = "idle";
    need(false);
  };
  function close(picked?: unknown): void {
    if (phase !== "open") return;
    const item = picked instanceof HTMLElement ? picked : undefined;
    const last = leave();
    mark(undefined);
    const closing = turn;
    if (last) look.hide(last, item, () => rest(closing));
    else rest(closing);
  }

  const dismiss = async (run: () => void): Promise<void> => {
    const all = [...page.querySelectorAll<HTMLElement>("[data-hold-trigger]")];
    const at = all.indexOf(trigger);
    const last = leave()!;
    mark(undefined);
    isLeaving = true;
    const hadFocus = page.activeElement === trigger;
    await look.dismiss!(last);
    isLeaving = false;
    const places = all.filter((other) => other !== trigger).map((other) => [itemOf(other), itemOf(other).getBoundingClientRect()] as const);
    try {
      run();
    } finally {
      if (await hasLeft(trigger)) {
        closeGap(places);
        if (hadFocus) focusQuietly(all[at + 1] ?? all[at - 1]);
      } else look.comeBack?.(last);
      rest(turn);
    }
  };

  const hold = attachHold(trigger, {
    delay: look.delay,
    canStart: () => phase !== "open" && !isLeaving && !options.isDisabled,
    onPress(event) {
      isPressed = true;
      from = { x: event.clientX, y: event.clientY };
      rendering = setTimeout(() => need(true), RENDER_AFTER);
      look.onPress?.(from, layer);
    },
    onAbandon() {
      isPressed = false;
      look.onRelease?.();
      if (phase === "idle") need(false);
    },
    onHold(event) {
      look.onRelease?.();
      openAt({ x: event.clientX, y: event.clientY }, false);
    },
    onMove(event, hasMoved) {
      if (hasMoved && parts) look.move(parts, { x: event.clientX, y: event.clientY }, from);
    },
    onEnd(_, { hasMoved, isCancelled }) {
      isPressed = false;
      if (!parts) return;
      const picked = marked;
      if (picked && hasMoved && !isCancelled) return picked.click();
      mark(undefined);
      // Taken away by the system: what is open stays open and is used by tapping.
      if (look.letGo(parts, hasMoved && !isCancelled)) close();
    },
  });

  const middle = (): HoldPoint => {
    const box = trigger.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  };
  const self: HoldController = {
    get isOpen() {
      return phase === "open";
    },
    place(next) {
      if (next === layer) return;
      if (!next) look.reset();
      layer = next;
      if (!next) return;
      Object.assign(next.style, { position: "fixed", inset: "0", zIndex: "100", touchAction: "none", pointerEvents: "none" });
      if (phase === "open") show();
      else if (isPressed) look.onPress?.(from, next);
    },
    open: (point) => openAt(point ?? middle(), true),
    close: () => close(),
    press: hold.press,
    cancel: hold.cancel,
    act(item, run, { isDismissing = false } = {}) {
      if (phase !== "open" || !parts || !isUsable(item)) return;
      feel(14);
      if (isDismissing && look.dismiss) return void dismiss(run);
      close(item);
      run();
    },
    click(event) {
      if (event.defaultPrevented) return;
      // Keyboards and screen readers click without a place.
      if (event.detail === 0) openAt(middle(), true);
      else openAt({ x: event.clientX, y: event.clientY }, false);
    },
    key(event) {
      if (event.key !== "ContextMenu" && !(event.key === "F10" && event.shiftKey)) return;
      event.preventDefault();
      openAt(middle(), true);
    },
    menu(event) {
      if (options.isDisabled) return;
      event.preventDefault();
      // The system's own long press, while ours counts. Control and click on a Mac is a right click.
      if (isPressed && !event.ctrlKey) return;
      hold.cancel();
      if (event.button === 2 || event.ctrlKey) openAt({ x: event.clientX, y: event.clientY }, false);
      else openAt(middle(), true);
    },
    destroy() {
      clearTimeout(rendering);
      clearTimeout(typing);
      hold.destroy();
      if (phase === "open") leave();
      look.reset();
      phase = "idle";
      if (opened === self) opened = undefined;
      controllers.delete(trigger);
    },
  };
  controllers.set(trigger, self);
  return self;
}

/** What an action is called: `aria-label`, or its text. */
export const nameOf = (item: HTMLElement): string => (item.getAttribute("aria-label") ?? item.textContent ?? "").trim();

/** Fades or grows something once, off the main thread. Resolves at the end. */
export const play = async (element: HTMLElement, frames: Keyframe[], duration: number): Promise<void> => {
  if (reducesMotion()) return;
  await element.animate(frames, { duration, easing: FLUID, fill: "forwards" }).finished.catch(() => {});
};
