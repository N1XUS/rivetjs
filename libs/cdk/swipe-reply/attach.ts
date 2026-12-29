import { attachHold, holderOf, moveFocus, ownPart, reducesMotion, tick } from "../gestures/index.tsx";
import { comeBack, enterBar, leaveBar, placeBar } from "./bar.ts";
import { createBarButtons, iconOf, isSwitchedOff } from "./bar-buttons.ts";
import { flyReaction, sendOff } from "./flight.ts";
import { createPull } from "./pull.ts";
import { rememberPlace, whenThere } from "./rendered.ts";
import type { SwipeReplyController, SwipeReplyOptions } from "./types.ts";

/** How long a finger rests before the bar opens, in milliseconds. */
const HOLD = 380;
/** A finger this far above or below the bar still slides over it, in pixels. */
const NEAR = { above: 40, below: 50 } as const;

/** What was picked, and how the page was at that moment. */
interface Pick {
  /** The reaction that goes onto the message. */
  id: string;
  /** Where its icon was in the bar, and starts from. */
  from: DOMRect;
  /** Whether others have chosen it already: theirs stays in its place until this one lands. */
  isThere: boolean;
  /** Finds the message again, which the app may have built anew. */
  findMessage: () => HTMLElement;
}

const controllers = new WeakMap<HTMLElement, SwipeReplyController>();

/** A chat message that is pulled aside to answer it, and held for reactions. Its parts are listed in CLAUDE.md. */
export function attachSwipeReply(root: HTMLElement, options: SwipeReplyOptions = {}): SwipeReplyController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const content = ownPart(root, "[data-swipe-reply]", "[data-reply-content]");
  if (!content) throw new Error("attachSwipeReply: the message has no [data-reply-content]");

  const document = root.ownerDocument;
  let isOpen = false;
  let bar: HTMLElement | null = null;
  /** Where the focus was when a button opened the bar. */
  let opener: HTMLElement | null = null;

  /** Gives a tick in the hand, unless the app wants silence. */
  const ticks = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  /** Tells whether this press may pull or hold the message. */
  const canUse = (event: PointerEvent): boolean => {
    const selectsText = options.isSelectable && event.pointerType === "mouse";
    return (
      !isOpen &&
      !options.isDisabled &&
      !selectsText &&
      !(event.target as Element).closest("[data-reaction-bar]")
    );
  };

  const buttons = createBarButtons(() => bar, ticks);
  const pull = createPull(root, content, options, { canUse, ticks, onStart: () => hold.cancel() });

  /* The bar --------------------------------------------------------------------------------------- */

  /** Asks the app for the bar, and lets it in as soon as it is on the page. */
  function open(pressed?: number): void {
    if (isOpen || options.isDisabled || options.hasReactions === false) return;
    isOpen = true;
    root.setAttribute("data-reacting", "");
    document.addEventListener("pointerdown", onOutside, true);
    options.onOpenChange?.(true);
    whenThere(
      () => (isOpen ? root.querySelector<HTMLElement>("[data-reaction-bar]") : null),
      (element) => enter(element, pressed),
    );
  }

  /** Puts the bar at the message and lets it grow out of the finger. */
  function enter(element: HTMLElement, pressed: number | undefined): void {
    bar = element;
    const all = buttons.list();
    comeBack(element, all);
    placeBar(root, element, pressed);
    if (!reducesMotion()) enterBar(element, all.map(iconOf));
    if (opener) moveFocus(buttons.preferred());
  }

  /** Lets the bar leave, and tells the app when it is gone. */
  function close(): void {
    if (!isOpen) return;
    const last = bar;
    const hadFocus = last?.contains(document.activeElement);
    isOpen = false;
    bar = null;
    buttons.forget();
    document.removeEventListener("pointerdown", onOutside, true);
    if (hadFocus) moveFocus(opener);
    opener = null;
    if (!last || reducesMotion()) onGone();
    else leaveBar(last, onGone);
  }

  /** Tells the app to take the bar away, unless it was opened again meanwhile. */
  function onGone(): void {
    if (isOpen) return;
    if (!root.querySelector("[data-reaction-landing]")) root.removeAttribute("data-reacting");
    options.onOpenChange?.(false);
  }

  /** Closes the bar when somebody presses anything else. */
  function onOutside(event: Event): void {
    if (!bar?.contains(event.target as Node)) close();
  }

  /** Closes the bar when Tab leaves it, and lets the focus go where it goes. */
  function onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!bar?.contains(event.target as Node) || !next || bar.contains(next)) return;
    opener = null;
    close();
  }

  /* The reaction ---------------------------------------------------------------------------------- */

  /** Puts the reaction of a button onto the message, or takes it off when it is there already. */
  function pick(button: HTMLElement): void {
    const id = button.dataset.reaction;
    if (!isOpen || !id || isSwitchedOff(button)) return;
    const badge = findBadge(root);
    const isSame = button.getAttribute("aria-pressed") === "true" || badge?.dataset.reactionBadge === id;
    const picked: Pick = {
      id,
      from: iconOf(button).getBoundingClientRect(),
      isThere: findCount(root, id) !== null,
      findMessage: rememberPlace(root, content!),
    };
    if (badge) sendOff(badge);
    if (!isSame) button.style.visibility = "hidden";
    close();
    options.onReact?.(isSame ? null : id);
    if (isSame) ticks(6);
    else land(picked);
  }

  /** Waits for the app to draw the reaction, and lets the icon fly to it from the bar. */
  function land({ id, from, isThere, findMessage }: Pick): void {
    whenThere(
      () => findCount(findMessage(), id) ?? findBadge(findMessage(), id),
      (badge) => {
        if (reducesMotion()) return;
        const message = badge.closest<HTMLElement>("[data-swipe-reply]")!;
        message.setAttribute("data-reacting", "");
        flyReaction({
          badge,
          message: message.querySelector<HTMLElement>("[data-reply-content]")!,
          from,
          isThere,
          tick: ticks,
          onRest() {
            if (!isOpen || message !== root) message.removeAttribute("data-reacting");
          },
        });
      },
    );
  }

  /* Controller ------------------------------------------------------------------------------------ */

  const hold = attachHold(root, {
    delay: HOLD,
    canStart: (event) => options.hasReactions !== false && canUse(event),
    onHold(event) {
      pull.cancel();
      ticks(18);
      open(event.clientX);
    },
    onMove(event, hasMoved) {
      if (!bar || !hasMoved) return;
      const box = bar.getBoundingClientRect();
      const isNear = event.clientY > box.top - NEAR.above && event.clientY < box.bottom + NEAR.below;
      buttons.raise(isNear ? buttons.at(event.clientX, box) : undefined);
    },
    onEnd(_, { hasMoved, isCancelled }) {
      // Let go where it was held: the bar stays, to be tapped.
      if (!hasMoved || isCancelled) return buttons.raise(undefined);
      const button = buttons.raised();
      if (!button) return close();
      if (button.dataset.reaction) return pick(button);
      buttons.raise(undefined);
      button.click();
    },
  });

  const controller: SwipeReplyController = {
    get isOpen() {
      return isOpen;
    },
    reply: pull.reply,
    open() {
      opener = holderOf(document);
      open();
    },
    close,
    pick,
    key(event) {
      if (!bar) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        return close();
      }
      const next = buttons.nextFor(event.key);
      if (!next) return;
      event.preventDefault();
      next.focus();
    },
    press(event) {
      hold.press(event);
      pull.press(event);
    },
    cancel() {
      hold.cancel();
      pull.cancel();
    },
    destroy() {
      hold.destroy();
      pull.destroy();
      document.removeEventListener("pointerdown", onOutside, true);
      root.removeEventListener("focusout", onFocusOut);
      controllers.delete(root);
    },
  };

  root.addEventListener("focusout", onFocusOut);
  controllers.set(root, controller);
  return controller;
}

/** Finds the reaction on the corner of a message, any or the one with this id. */
const findBadge = (message: HTMLElement, id?: string): HTMLElement | null =>
  message.querySelector(id ? `[data-reaction-badge="${CSS.escape(id)}"]` : "[data-reaction-badge]");

/** Finds a reaction that stands on the message with its number. */
const findCount = (message: HTMLElement, id: string): HTMLElement | null =>
  message.querySelector(`[data-reaction-count="${CSS.escape(id)}"]`);
