// A chat message that is pulled aside to answer it, and held for a bar of reactions. Reads its parts by attribute:
//   [data-swipe-reply]                     stays where it is; the bar is placed against it
//     [data-reply-content]                 moves: the bubble, the arrow and the reaction on it
//       [data-reply-arrow]                 outside the edge the message leaves
//       [data-reaction-badge=<id>]         the reaction on the message, rendered by the app
//     [data-reaction-bar] > [data-reaction=<id>] > svg     rendered by the app while the bar is open
// The app renders the bar and the reaction; this file waits for them and animates them in.
import {
  attachDrag,
  attachHold,
  clamp,
  directionOf,
  holderOf,
  moveFocus,
  reducesMotion,
  resist,
  samplesDuration,
  springCurve,
  springValue,
  tick,
  type Gesture,
  type SpringValue,
} from "../gestures/index.tsx";
import { flyReaction, sendOff } from "./flight.ts";
import { leaveFrom } from "./quote.ts";

export interface SwipeReplyOptions {
  /** Pulled far enough and let go. Without it the message cannot be pulled. */
  onReply?: () => void;
  /** Holding opens the bar. @default true */
  hasReactions?: boolean;
  /** Render the bar while this is true. It is called with `false` once the bar has left. */
  onOpenChange?: (isOpen: boolean) => void;
  /** An id was picked, or `null`: the one that was there was picked again. Render the reaction now, it lands on the message. */
  onReact?: (id: string | null) => void;
  /** With a mouse the text can be selected; the mouse then neither pulls nor holds. */
  isSelectable?: boolean;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
}

export interface SwipeReplyController extends Gesture {
  readonly isOpen: boolean;
  /** The same as a pull, for a button. */
  reply(): void;
  /** Opens the bar and puts the focus on it, for a button. */
  open(): void;
  close(): void;
  /** Picks the reaction of a button in the bar. */
  pick(button: HTMLElement): void;
  /** Arrow keys, Home, End and Escape in the bar. */
  key(event: KeyboardEvent): void;
}

/** Letting go from here on answers. */
const ARMED = 56;
/** A resting finger trembles: going back takes this much. */
const SLACK = 10;
/** The message follows the finger up to here, then slower and slower. */
const LOOSE = 72;
const HOLD = 380;
/** Space the bar needs above a message, else it goes below. */
const ROOM = 66;

const controllers = new WeakMap<HTMLElement, SwipeReplyController>();

/** Calls `use` before the first paint in which `find` has something. An app may render a task later than it was told. */
const whenThere = (find: () => HTMLElement | null, use: (element: HTMLElement) => void, frames = 12): void => {
  const found = find();
  if (found) use(found);
  else if (frames) requestAnimationFrame(() => whenThere(find, use, frames - 1));
};

/** What cuts the message off: the scroll container, else the window. */
const boundsOf = (element: HTMLElement): { top: number; left: number; right: number } => {
  for (let parent = element.parentElement; parent; parent = parent.parentElement)
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) {
      const { top, left, right } = parent.getBoundingClientRect();
      return { top: Math.max(0, top), left, right };
    }
  return { top: 0, left: 0, right: element.ownerDocument.documentElement.clientWidth };
};

export function attachSwipeReply(root: HTMLElement, options: SwipeReplyOptions = {}): SwipeReplyController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const content = root.querySelector<HTMLElement>("[data-reply-content]");
  if (!content) throw new Error("attachSwipeReply: the message has no [data-reply-content]");
  const arrow = content.querySelector<HTMLElement>("[data-reply-arrow]");

  let direction: 1 | -1 = 1;
  let isArmed = false;
  let isOpen = false;
  let bar: HTMLElement | null = null;
  let from = 0;
  /** Where the focus was when the keyboard opened the bar. */
  let opener: HTMLElement | null = null;

  const ticks = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  const canUse = (event: PointerEvent): boolean =>
    !options.isDisabled && !(options.isSelectable && event.pointerType === "mouse") && !(event.target as Element).closest("[data-reaction-bar]");

  /* Pull ------------------------------------------------------------------------------------------------------------------- */
  const x = springValue(0, {
    pose: (value) => {
      const share = clamp((value * direction) / ARMED, 0, 1);
      const parts: [HTMLElement, Record<string, string | number>][] = [[content, { transform: `translate3d(${value}px, 0, 0)` }]];
      if (arrow) parts.push([arrow, { opacity: share, transform: `scale(${0.5 + 0.5 * share})` }]);
      return parts;
    },
  });
  const arm = (isOn: boolean): void => {
    if (isOn === isArmed) return;
    isArmed = isOn;
    root.toggleAttribute("data-armed", isOn);
    ticks(isOn ? 14 : 6);
  };
  const reply = (): void => {
    if (options.isDisabled) return;
    leaveFrom(arrow);
    options.onReply?.();
  };
  const drag = attachDrag(root, {
    axis: "x",
    canStart: (event) => !isOpen && !!options.onReply && canUse(event),
    onStart() {
      direction = directionOf(root);
      from = x.get();
      x.stop();
      hold.cancel();
      root.setAttribute("data-swiping", "");
    },
    onMove(delta) {
      const way = (from + delta.x) * direction;
      const value = way < 0 ? resist(way, 20) : way < LOOSE ? way : LOOSE + resist(way - LOOSE, 40);
      x.set(value * direction);
      arm(value >= (isArmed ? ARMED - SLACK : ARMED));
    },
    onEnd({ vx, isCancelled }) {
      const canReply = isArmed && !isCancelled;
      if (canReply) reply();
      isArmed = false;
      root.removeAttribute("data-armed");
      x.to(0, {
        velocity: isCancelled ? 0 : vx,
        damping: 28,
        onRest() {
          root.removeAttribute("data-swiping");
          content.style.transform = "";
        },
      });
    },
  });

  /* Bar -------------------------------------------------------------------------------------------------------------------- */
  const buttonsOf = (): HTMLElement[] => (bar ? [...bar.querySelectorAll<HTMLElement>("[data-reaction]")] : []);
  const iconOf = (button: HTMLElement): HTMLElement | SVGElement => button.querySelector("svg") ?? button;
  /** How far each button has come up to the finger. */
  let raised = new Map<HTMLElement, SpringValue>();
  let under: HTMLElement | undefined;
  const raise = (button: HTMLElement | undefined): void => {
    if (button === under) return;
    if (under) raised.get(under)?.to(0, { stiffness: 420, damping: 24 });
    under = button;
    if (!button) return;
    let spring = raised.get(button);
    if (!spring)
      raised.set(
        button,
        (spring = springValue(0, { precision: 0.01, pose: (value) => [[button, { transform: `translateY(${-12 * value}px) scale(${1 + 0.45 * value})` }]] })),
      );
    spring.to(1, { stiffness: 420, damping: 18 });
    ticks(5);
  };

  const enter = (element: HTMLElement, pressed: number | undefined): void => {
    bar = element;
    // Opened again while it was still leaving: the same bar comes back.
    element.inert = false;
    for (const animation of element.getAnimations()) animation.cancel();
    for (const button of buttonsOf()) button.style.transform = button.style.visibility = "";
    const box = root.getBoundingClientRect();
    const limits = boundsOf(root);
    const width = element.offsetWidth;
    const isBelow = box.top - limits.top < ROOM;
    const isAtEnd = element.dataset.side === "end";
    const wanted = isAtEnd === (directionOf(root) === 1) ? box.right - width : box.left;
    const left = clamp(wanted, limits.left + 8, Math.max(limits.left + 8, limits.right - width - 8));
    element.style.left = `${left - box.left}px`;
    element.style.right = "auto";
    element.style.top = isBelow ? "calc(100% + 8px)" : "auto";
    element.style.bottom = isBelow ? "auto" : "calc(100% + 8px)";
    element.style.transformOrigin = `${clamp((pressed ?? left + width / 2) - left, 20, width - 20)}px ${isBelow ? "0" : "100%"}`;
    if (!reducesMotion()) {
      const curve = springCurve(420, 24);
      element.animate(
        curve.map((share) => ({ opacity: Math.min(1, share * 2.5), transform: `scale(${0.6 + 0.4 * share})` })),
        { duration: samplesDuration(curve) },
      );
      const bouncy = springCurve(420, 18);
      buttonsOf().forEach((button, i) =>
        iconOf(button).animate(
          bouncy.map((share) => ({ opacity: clamp(share * 2, 0, 1), transform: `translateY(${18 * (1 - share)}px) scale(${0.5 + 0.5 * share})` })),
          { duration: samplesDuration(bouncy), delay: 50 + i * 36, fill: "backwards" },
        ),
      );
    }
    if (opener) moveFocus(buttonsOf().find((button) => button.getAttribute("aria-pressed") === "true") ?? buttonsOf()[0]);
  };
  const outside = (event: Event): void => {
    if (!bar?.contains(event.target as Node)) close();
  };
  const show = (pressed?: number): void => {
    if (isOpen || options.isDisabled || options.hasReactions === false) return;
    isOpen = true;
    root.setAttribute("data-reacting", "");
    root.ownerDocument.addEventListener("pointerdown", outside, true);
    options.onOpenChange?.(true);
    whenThere(
      () => (isOpen ? root.querySelector<HTMLElement>("[data-reaction-bar]") : null),
      (element) => enter(element, pressed),
    );
  };
  const close = (): void => {
    if (!isOpen) return;
    const last = bar;
    const hadFocus = last?.contains(root.ownerDocument.activeElement);
    isOpen = false;
    bar = null;
    under = undefined;
    raised = new Map();
    root.ownerDocument.removeEventListener("pointerdown", outside, true);
    if (hadFocus) moveFocus(opener);
    opener = null;
    const gone = (): void => {
      if (isOpen) return;
      if (!root.querySelector("[data-reaction-landing]")) root.removeAttribute("data-reacting");
      options.onOpenChange?.(false);
    };
    if (!last || reducesMotion()) return gone();
    last.inert = true;
    last.animate([{}, { opacity: 0, transform: "scale(0.92)" }], { duration: 140, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" }).onfinish = gone;
  };
  const badge = (id?: string, message = root): HTMLElement | null =>
    message.querySelector<HTMLElement>(id ? `[data-reaction-badge="${CSS.escape(id)}"]` : "[data-reaction-badge]");
  /** The message on the page. An app may build its list again for a new reaction: then it is the one in the same place with the same text. */
  const place = (): (() => HTMLElement) => {
    const all = (): NodeListOf<HTMLElement> => root.ownerDocument.querySelectorAll("[data-swipe-reply]");
    const index = [...all()].indexOf(root);
    const text = content.textContent;
    return () => {
      if (root.isConnected) return root;
      const other = all()[index];
      return other?.querySelector("[data-reply-content]")?.textContent === text ? other : root;
    };
  };
  const pick = (button: HTMLElement): void => {
    const id = button.dataset.reaction;
    if (!isOpen || !id) return;
    const icon = iconOf(button).getBoundingClientRect();
    const before = badge();
    const isSame = before?.dataset.reactionBadge === id;
    const find = place();
    if (before) sendOff(before);
    if (!isSame) button.style.visibility = "hidden";
    close();
    options.onReact?.(isSame ? null : id);
    if (isSame) return ticks(6);
    whenThere(
      () => badge(id, find()),
      (element) => {
        if (reducesMotion()) return;
        const message = element.closest<HTMLElement>("[data-swipe-reply]")!;
        message.setAttribute("data-reacting", "");
        flyReaction({
          badge: element,
          message: message.querySelector<HTMLElement>("[data-reply-content]")!,
          from: icon,
          tick: ticks,
          onRest() {
            if (!isOpen || message !== root) message.removeAttribute("data-reacting");
          },
        });
      },
    );
  };

  const hold = attachHold(root, {
    delay: HOLD,
    canStart: (event) => !isOpen && options.hasReactions !== false && canUse(event),
    onHold(event) {
      drag.cancel();
      ticks(18);
      show(event.clientX);
    },
    onMove(event, hasMoved) {
      if (!bar || !hasMoved) return;
      const box = bar.getBoundingClientRect();
      const buttons = buttonsOf();
      const isNear = event.clientY > box.top - 40 && event.clientY < box.bottom + 50;
      const width = buttons[0]?.offsetWidth ?? 1;
      const inset = (box.width - width * buttons.length) / 2;
      const index = clamp(Math.floor((event.clientX - box.left - inset) / width), 0, buttons.length - 1);
      raise(isNear ? buttons[directionOf(bar) === 1 ? index : buttons.length - 1 - index] : undefined);
    },
    onEnd(_, { hasMoved, isCancelled }) {
      // Let go where it was held: the bar stays, to be tapped.
      if (!hasMoved || isCancelled) return raise(undefined);
      if (under) pick(under);
      else close();
    },
  });

  const self: SwipeReplyController = {
    get isOpen() {
      return isOpen;
    },
    reply,
    open() {
      opener = holderOf(root.ownerDocument);
      show();
    },
    close,
    pick,
    key(event) {
      if (!bar) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        return close();
      }
      const buttons = buttonsOf();
      const at = buttons.indexOf(root.ownerDocument.activeElement as HTMLElement);
      if (at < 0) return;
      const step = event.key === "ArrowRight" ? directionOf(bar) : event.key === "ArrowLeft" ? -directionOf(bar) : 0;
      const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : step ? (at + step + buttons.length) % buttons.length : -1;
      if (next < 0) return;
      event.preventDefault();
      buttons[next]!.focus();
    },
    press(event) {
      hold.press(event);
      drag.press(event);
    },
    cancel() {
      hold.cancel();
      drag.cancel();
    },
    destroy() {
      hold.destroy();
      drag.destroy();
      x.stop();
      content.style.transform = "";
      root.ownerDocument.removeEventListener("pointerdown", outside, true);
      root.removeEventListener("focusout", blur);
      controllers.delete(root);
    },
  };
  /** Tab leaves the bar: it closes. */
  const blur = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (bar?.contains(event.target as Node) && next && !bar.contains(next)) {
      opener = null;
      close();
    }
  };
  root.addEventListener("focusout", blur);
  controllers.set(root, self);
  return self;
}
