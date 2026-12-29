import { glide, reducesMotion, usesPointer, watchInput } from "../gestures/index.tsx";
import { createClock } from "./clock.ts";
import { createFades, FAST, visibilityOf } from "./fades.ts";
import { focusBar, focusRow, holderIn, passFocus } from "./focus.ts";
import { findParts, itemOf, othersOf, partOf } from "./parts.ts";
import { createShape } from "./shape.ts";
import type { UndoBarController, UndoBarOptions, UndoBarState } from "./types.ts";

/** How long a row waits when the host says nothing, in milliseconds. */
const DURATION = 5000;

const controllers = new WeakMap<HTMLElement, UndoBarController>();

/** Makes a deleted row fold up where it was, and wait there before it is really gone. */
export function attachUndoBar(root: HTMLElement, options: UndoBarOptions = {}): UndoBarController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const { ownerDocument: document } = root;
  const view = document.defaultView!;
  const { skin, content, pill, status } = findParts(root);
  watchInput(document);

  let state: UndoBarState = root.dataset.state === "gone" ? "gone" : "idle";
  /** A deletion nobody has heard of yet. */
  let isOwed = false;
  /** The time is over and the bar fades. Nothing can take the deletion back now. */
  let isLeaving = false;
  /** What had the focus when the row was folded. */
  let holderBefore: HTMLElement | null = null;
  /** We move the focus right now, not the person. */
  let isMoved = false;

  const shape = createShape(root, skin, pill, () => state === "pending");
  const fades = createFades();

  /** Writes a state, and tells the host about it. */
  const setState = (next: UndoBarState, error?: unknown): void => {
    state = next;
    root.dataset.state = next;
    options.onStateChange?.(next, error);
  };
  /** Tells a screen reader, or takes the last words away. */
  const say = (text: string): void => {
    if (status) status.textContent = text;
  };
  /** Changes the page, and lets the rest of the list slide to its new place. */
  const slideOthers = (change: () => void): void =>
    glide(othersOf(root), change, { list: itemOf(root).parentElement });
  /** Changes the state; everything goes on from how it looks at this moment. */
  const turn = (next: UndoBarState, change?: () => void, error?: unknown): void => {
    const isBar = next === "pending";
    const contentBefore = visibilityOf(content);
    const pillBefore = visibilityOf(pill);
    slideOthers(() => {
      change?.();
      setState(next, error);
      // It may come back with another height: a message, or a narrower page.
      if (!isBar) shape.measure();
    });
    fades.fade(content, !isBar, contentBefore);
    fades.fade(pill, isBar, pillBefore);
    shape.foldTo(isBar);
  };

  /** The deletion did not work: the row comes back and says so. */
  const fail = (error: unknown): void => {
    if (!root.isConnected) return;
    const { errorMessage = "" } = options;
    const message = typeof errorMessage === "function" ? errorMessage(error) : errorMessage;
    /** Puts the row back into the list, with the message in it. */
    const showAgain = (): void => {
      itemOf(root).style.display = "";
      say(message);
    };
    turn("failed", showAgain, error);
  };
  /** Tells the host to delete it for real, once. */
  const tell = (): void => {
    if (!isOwed) return;
    isOwed = false;
    try {
      const answer = options.onCommit?.();
      if (answer instanceof Promise) answer.catch(fail);
    } catch (error) {
      fail(error);
    }
  };
  /** The bar has faded: the list closes the gap. */
  const vanish = (): void => {
    isLeaving = false;
    slideOthers(() => {
      passFocus(root);
      itemOf(root).style.display = "none";
      setState("gone");
    });
    tell();
  };
  /** The time is over: the bar fades, then the row is gone. */
  const leave = (): void => {
    if (state !== "pending" || isLeaving) return;
    isLeaving = true;
    clock.stop();
    if (reducesMotion()) return vanish();
    const frames = [{}, { opacity: 0, transform: "scale(0.92)" }];
    const animation = root.animate(frames, { duration: 180, easing: FAST, fill: "forwards" });
    animation.onfinish = () => {
      if (isLeaving) vanish();
      animation.cancel();
    };
  };
  const clock = createClock(() => state === "pending" && !isLeaving, leave);
  /** The last moment in which something can still be sent. */
  const goAway = (): void => {
    if (!isOwed) return;
    clock.stop();
    isLeaving = false;
    itemOf(root).style.display = "none";
    setState("gone");
    tell();
  };

  /** Takes the focus along into the bar. Only somebody at the keyboard makes the clock wait with it. */
  const moveIntoBar = (): void => {
    // Asked here and not on `focusin`: on the first press of a page the event being handled is the only sign of a pointer.
    const isKeyboard = !usesPointer(document);
    isMoved = true;
    focusBar(root, pill);
    isMoved = false;
    if (isKeyboard) clock.hold("focus", true);
  };
  /** Folds the row and starts the clock. */
  const remove = (): void => {
    if (state === "pending" || state === "gone") return;
    // The message of a failed deletion makes the row taller.
    say("");
    const holder = holderIn(root);
    // On its way back it still has the size of the row it was folded from.
    if (!shape.isMoving) shape.measure();
    holderBefore = holder && content.contains(holder) ? holder : null;
    isOwed = true;
    const duration = options.duration ?? DURATION;
    turn("pending");
    say(options.announcement ?? "");
    clock.wind(duration, partOf<SVGGeometryElement>(root, "ring"));
    root.toggleAttribute("data-timeless", duration === Infinity);
    if (holder) moveIntoBar();
    if (document.hidden) clock.hold("hidden", true);
    clock.run();
  };
  /** Shows a row again that was gone already. */
  const bringBack = (): void =>
    turn("idle", () => {
      itemOf(root).style.display = "";
      say("");
    });
  /** Takes the deletion back while the bar still waits. */
  const undo = (): void => {
    if (state === "gone") return bringBack();
    if (state !== "pending" || isLeaving) return;
    const holder = holderIn(root);
    clock.stop();
    isOwed = false;
    turn("idle");
    say("");
    if (holder) focusRow(content, holderBefore);
    options.onUndo?.();
  };

  const events = new AbortController();
  const { signal } = events;
  // A mouse that moves over the bar, not one that rested where the bar came up: that would stop the clock for good.
  pill.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "mouse") clock.hold("pointer", true);
    },
    { signal },
  );
  pill.addEventListener("pointerleave", () => clock.hold("pointer", false), { signal });
  pill.addEventListener(
    "focusin",
    () => {
      // Focus that came with a click does not count, or the clock would never go on.
      if (!isMoved && !usesPointer(document)) clock.hold("focus", true);
    },
    { signal },
  );
  pill.addEventListener(
    "focusout",
    (event) => {
      if (!pill.contains(event.relatedTarget as Node | null)) clock.hold("focus", false);
    },
    { signal },
  );
  document.addEventListener("visibilitychange", () => clock.hold("hidden", document.hidden), { signal });
  view.addEventListener("pagehide", goAway, { signal });

  const self: UndoBarController = {
    get state() {
      return state;
    },
    remove,
    undo,
    commit: leave,
    dismiss() {
      if (state === "failed") turn("idle", () => say(""));
    },
    destroy() {
      goAway();
      clock.destroy();
      shape.destroy();
      fades.cancel();
      events.abort();
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
