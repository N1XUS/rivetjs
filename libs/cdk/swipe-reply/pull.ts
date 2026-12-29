import { attachDrag, clamp, directionOf, ownPart, resist, springValue } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import { leaveFrom } from "./quote.ts";
import type { SwipeReplyOptions } from "./types.ts";

/** Letting go from here on answers, in pixels. */
const ARMED = 56;
/** A resting finger trembles: going back takes this much. */
const SLACK = 10;
/** The message follows the finger up to here, then slower and slower. */
const LOOSE = 72;

/** What the pull needs to know from the message, and tells it. */
interface PullActions {
  /** Tells whether this press may move the message. */
  canUse(event: PointerEvent): boolean;
  /** Gives a tick in the hand. */
  ticks(ms: number): void;
  /** Called when the press has become a pull, which ends a hold. */
  onStart(): void;
}

/** The message under a finger: it goes aside, and far enough it answers. */
export interface Pull extends Pick<Gesture, "press" | "cancel" | "destroy"> {
  /** Answers the message, as a pull that went far enough. */
  reply(): void;
}

/** Lets a finger pull the content of a message aside, with the arrow coming up behind it. */
export function createPull(
  root: HTMLElement,
  content: HTMLElement,
  options: SwipeReplyOptions,
  actions: PullActions,
): Pull {
  const arrow = ownPart(root, "[data-swipe-reply]", "[data-reply-arrow]");
  let direction: 1 | -1 = 1;
  let isArmed = false;
  let from = 0;

  const offset = springValue(0, {
    pose(x) {
      const share = clamp((x * direction) / ARMED, 0, 1);
      const message = [content, { transform: `translate3d(${x}px, 0, 0)` }] as const;
      if (!arrow) return [message];
      return [message, [arrow, { opacity: share, transform: `scale(${0.5 + 0.5 * share})` }]];
    },
  });

  /** Marks the pull as far enough or not, with a tick at each change. */
  const setArmed = (isOn: boolean): void => {
    if (isOn === isArmed) return;
    isArmed = isOn;
    root.toggleAttribute("data-armed", isOn);
    actions.ticks(isOn ? 14 : 6);
  };

  /** Tells the app to answer, and remembers the arrow for the box above the composer. */
  const reply = (): void => {
    if (options.isDisabled) return;
    leaveFrom(arrow);
    options.onReply?.();
  };

  /** Lets the message go back to its place with the speed of the finger. */
  const goBack = (velocity: number): void =>
    offset.to(0, {
      velocity,
      damping: 28,
      onRest() {
        root.removeAttribute("data-swiping");
        content.style.transform = "";
      },
    });

  const drag = attachDrag(root, {
    axis: "x",
    canStart: (event) => !!options.onReply && actions.canUse(event),
    onStart() {
      direction = directionOf(root);
      from = offset.get();
      offset.stop();
      actions.onStart();
      root.setAttribute("data-swiping", "");
    },
    onMove({ x }) {
      const way = withResistance((from + x) * direction);
      offset.set(way * direction);
      setArmed(way >= (isArmed ? ARMED - SLACK : ARMED));
    },
    onEnd({ vx, isCancelled }) {
      if (isArmed && !isCancelled) reply();
      isArmed = false;
      root.removeAttribute("data-armed");
      goBack(isCancelled ? 0 : vx);
    },
  });

  return {
    reply,
    press: drag.press,
    cancel: drag.cancel,
    /** Stops listening and puts the message back in its place. */
    destroy() {
      drag.destroy();
      offset.stop();
      content.style.transform = "";
    },
  };
}

/** How far the message goes for a finger that went this far: freely at first, then slower, and hardly the wrong way. */
function withResistance(way: number): number {
  if (way < 0) return resist(way, 20);
  return way < LOOSE ? way : LOOSE + resist(way - LOOSE, 40);
}
