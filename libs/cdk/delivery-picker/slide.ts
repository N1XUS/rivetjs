import { attachDrag, controlIn, directionOf, moveFocus } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import { radioOf } from "./parts.ts";
import type { DeliveryParts } from "./parts.ts";

/** What a finger on the days can cause. */
interface SlideActions {
  /** Tells whether somebody may choose right now. */
  canChoose(): boolean;
  /** Called when the finger begins to slide. */
  onStart(): void;
  /** Called on every move with how far along the days the finger is, 0 to 1, below or above past the ends. */
  onPass(share: number): void;
  /** Called when the browser took the finger away, before `onEnd`. */
  onCancel(): void;
  /** Called when the finger has left, in any case. */
  onEnd(): void;
}

/** Where the days stand. Measured once when the finger begins to slide. */
interface Track {
  /** The left edge of all days on the screen. */
  left: number;
  /** How wide all days are together. */
  width: number;
  /** Whether the first day stands on the right. */
  isReversed: boolean;
}

/** A finger slides along the days and chooses each one it passes. A list that scrolls is pulled by the mouse instead. */
export interface DeliverySlide extends Gesture {
  /** Whether a finger is sliding right now. */
  readonly isHeld: boolean;
}

/** Attaches the slide to the days and marks the root with `data-held` while it lasts. */
export function createSlide(
  root: HTMLElement,
  days: HTMLElement,
  parts: DeliveryParts,
  actions: SlideActions,
): DeliverySlide {
  let track: Track | undefined;
  /** How far the list was scrolled when a mouse began to pull it. */
  let pulledFrom: number | undefined;

  /** Tells whether the days are a list that scrolls. */
  const isScrolling = (): boolean => days.hasAttribute("data-scrolls");

  /** Finds out whether a press is meant for a button, a link or a field of the app in a day. */
  const isForApp = (target: EventTarget | null): boolean => {
    const control = controlIn(target, days);
    return !!control && !parts.all("day").some((label) => label === control || radioOf(label) === control);
  };

  /** Marks the picker as held and remembers where the days stand. */
  const start = (event: PointerEvent): void => {
    const { left, width } = days.getBoundingClientRect();
    track = { left, width, isReversed: directionOf(days) < 0 };
    actions.onStart();
    root.setAttribute("data-held", "");
    if (event.pointerType === "mouse") moveFocus(days.querySelector<HTMLElement>("input:checked"));
  };

  const gesture = attachDrag(days, {
    axis: "x",
    // A list that scrolls keeps its finger. A mouse has none, so it may pull the list.
    canStart: (event) =>
      actions.canChoose() && !isForApp(event.target) && (!isScrolling() || event.pointerType === "mouse"),
    onStart(event) {
      if (isScrolling()) pulledFrom = days.scrollLeft;
      else start(event);
    },
    onMove({ x }, event) {
      if (pulledFrom !== undefined) days.scrollLeft = pulledFrom - x;
      else if (track) actions.onPass(shareAt(track, event.clientX));
    },
    onEnd({ isCancelled }) {
      if (pulledFrom !== undefined) {
        pulledFrom = undefined;
        return;
      }
      if (isCancelled) actions.onCancel();
      track = undefined;
      root.removeAttribute("data-held");
      actions.onEnd();
    },
  });

  const slide: DeliverySlide = {
    ...gesture,
    get isHeld() {
      return track !== undefined;
    },
  };
  return slide;
}

/** Finds how far along the days a finger is, in the direction they run. */
function shareAt({ left, width, isReversed }: Track, x: number): number {
  const share = (x - left) / width;
  return isReversed ? 1 - share : share;
}
