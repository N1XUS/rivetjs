import { attachHold, tick } from "../gestures/index.tsx";
import { actionOf, focusItem, isUsable } from "./actions.ts";
import { focusIn, hasLeft, rememberPlaces, triggersOf } from "./dismissal.ts";
import { createFocusReturn } from "./focus-return.ts";
import { createLayerRequest } from "./layer-request.ts";
import { createMenuKeys } from "./menu-keys.ts";
import { createOpenEvents } from "./open-events.ts";
import { createTriggerEvents, placeOf } from "./trigger-events.ts";
import type { HoldController, HoldLook, HoldMenuOptions, HoldParts, HoldPoint } from "./types.ts";

/** The layer covers the page. Only an open one takes presses. */
const LAYER_STYLE = {
  position: "fixed",
  inset: "0",
  zIndex: "100",
  touchAction: "none",
  pointerEvents: "none",
};

/** `dismissing`: the lifted element disappears, nothing opens until the app has removed the trigger. */
type Phase = "idle" | "open" | "closing" | "dismissing";

const controllers = new WeakMap<HTMLElement, HoldController>();
/** One open layer per page. */
let opened: HoldController | undefined;

/** Connects a trigger with its layer: opening, choosing and every way out. How it moves comes from `look`. */
export function attachHoldLayer(
  trigger: HTMLElement,
  options: HoldMenuOptions,
  look: HoldLook,
): HoldController {
  const existing = controllers.get(trigger);
  if (existing) return existing;
  const page = trigger.ownerDocument;
  const focus = createFocusReturn(trigger);
  const request = createLayerRequest(options);

  let phase: Phase = "idle";
  let layer: HTMLElement | undefined;
  let parts: HoldParts | undefined;
  let marked: HTMLElement | undefined;
  /** Counts the openings: the end of an older closing must not end a newer opening. */
  let turn = 0;
  let givePageBack: (() => void) | undefined;
  /** The finger, or the mouse button, that is down on the trigger. */
  const finger = { isDown: false, from: { x: 0, y: 0 } as HoldPoint };

  /** Gives a tick in the hand, unless the host wants none. */
  const feel = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  /** Marks one action and takes the mark off the last one. */
  const mark = (item: HTMLElement | undefined): void => {
    if (item === marked) return;
    marked?.removeAttribute("data-marked");
    marked = item;
    item?.setAttribute("data-marked", "");
    layer?.toggleAttribute("data-marking", item !== undefined);
    look.onMark?.(item);
    if (item && finger.isDown) feel(6);
  };
  /** The keyboard and a screen reader mark by focus. */
  const markFocused = (event: FocusEvent): void => mark(actionOf(event.target));

  const keys = createMenuKeys(page, {
    items: () => parts?.items,
    onUse: () => (focus.isKeyboard = true),
    close: () => close(),
  });
  const takePage = createOpenEvents(page, { onKey: keys.press, close: () => close() });

  /** Opens at a point, unless something keeps it from opening. The layer may come later. */
  const openAt = (point: HoldPoint, withKeyboard: boolean, opener?: HTMLElement): void => {
    if (options.isDisabled || phase === "open" || phase === "dismissing") return;
    focus.remember(opener, layer);
    // Opened again while it was closing.
    if (phase === "closing") look.reset();
    if (opened !== self) opened?.close();
    opened = self;
    phase = "open";
    turn++;
    finger.from = point;
    focus.isKeyboard = withKeyboard;
    feel(18);
    request.need(true);
    options.onOpenChange?.(true);
    show();
  };

  /** Shows the layer as soon as there is one and it has to be open. */
  const show = (): void => {
    if (!layer || phase !== "open") return;
    const menu = layer.querySelector<HTMLElement>("[data-hold-menu]");
    if (!menu) return;
    const shown = layer;
    // One opening may come here twice. First of all, or it takes away what is added below.
    givePageBack?.();
    const items = [...menu.querySelectorAll<HTMLElement>("[data-hold-item]")];
    parts = { trigger, layer, menu, items, mark };
    layer.style.pointerEvents = "auto";
    look.show(parts, finger.from);
    layer.setAttribute("data-open", "");
    layer.addEventListener("focusin", markFocused);
    if (focus.isKeyboard) focusItem(items.find(isUsable));
    else focus.moveTo(menu);
    const stop = takePage(shown);
    givePageBack = () => {
      stop();
      shown.removeEventListener("focusin", markFocused);
    };
  };

  /** Gives page and focus back. The look still has to go back, with the parts this returns. */
  const leave = (next: Phase): HoldParts | undefined => {
    phase = next;
    if (opened === self) opened = undefined;
    givePageBack?.();
    const last = parts;
    givePageBack = parts = undefined;
    if (layer) {
      focus.giveBack(layer);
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
    request.need(false);
  };
  /** Closes. `picked`: the action that was chosen, which a look may treat in another way. */
  const close = (picked?: HTMLElement): void => {
    if (phase !== "open") return;
    const last = leave("closing");
    mark(undefined);
    const closing = turn;
    if (last) look.hide(last, picked, () => rest(closing));
    else rest(closing);
  };

  /** Lets the lifted element disappear, then lets the app remove the trigger and closes the gap. */
  const dismiss = async (run: () => void): Promise<void> => {
    const triggers = triggersOf(page);
    const at = triggers.indexOf(trigger);
    const last = leave("dismissing")!;
    mark(undefined);
    const hadFocus = focus.isBack();
    await look.dismiss!(last);
    if (phase === "dismissing") phase = "closing";
    const closeGap = rememberPlaces(triggers.filter((other) => other !== trigger));
    try {
      run();
    } finally {
      if (await hasLeft(trigger)) {
        closeGap();
        if (hadFocus) focusIn(triggers[at + 1] ?? triggers[at - 1], focus.moveTo);
      } else look.comeBack?.(last);
      rest(turn);
    }
  };

  const hold = attachHold(trigger, {
    delay: look.delay,
    canStart: ({ target }) =>
      (phase === "idle" || phase === "closing") &&
      !options.isDisabled &&
      !(target instanceof Element && target.closest("[data-hold-button]")),
    onPress(event) {
      finger.isDown = true;
      finger.from = placeOf(event);
      request.needSoon();
      look.onPress?.(finger.from, layer);
    },
    onAbandon() {
      finger.isDown = false;
      look.onRelease?.();
      if (phase === "idle") request.need(false);
    },
    onHold(event) {
      look.onRelease?.();
      openAt(placeOf(event), false);
    },
    onMove(event, hasMoved) {
      if (hasMoved && parts) look.move(parts, placeOf(event), finger.from);
    },
    onEnd(_, { hasMoved, isCancelled }) {
      finger.isDown = false;
      if (!parts) return;
      const isMeant = hasMoved && !isCancelled;
      if (marked && isMeant) return marked.click();
      mark(undefined);
      // Taken away by the system: what is open stays open and is used by tapping.
      if (look.letGo(parts, isMeant)) close();
    },
  });
  const events = createTriggerEvents(trigger, {
    options,
    openAt,
    isPressed: () => finger.isDown,
    cancelHold: hold.cancel,
  });

  const self: HoldController = {
    ...events,
    get isOpen() {
      return phase === "open";
    },
    close: () => close(),
    press: hold.press,
    cancel: hold.cancel,
    place(next) {
      if (next === layer) return;
      if (!next) look.reset();
      layer = next;
      if (!next) return;
      Object.assign(next.style, LAYER_STYLE);
      if (phase === "open") show();
      else if (finger.isDown) look.onPress?.(finger.from, next);
    },
    act(item, run, { isDismissing = false } = {}) {
      if (phase !== "open" || !parts || !isUsable(item)) return;
      feel(14);
      if (isDismissing && look.dismiss) return void dismiss(run);
      close(item);
      run();
    },
    destroy() {
      request.destroy();
      keys.destroy();
      hold.destroy();
      if (phase === "open") leave("closing");
      look.reset();
      phase = "idle";
      if (opened === self) opened = undefined;
      controllers.delete(trigger);
    },
  };
  controllers.set(trigger, self);
  return self;
}
