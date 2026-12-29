import { attachDrag, clamp, controlIn, targetOf } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import type { CameraParts } from "./parts.ts";
import type { Timeline } from "./timeline.ts";

/** What a finger on the picture or the track can cause. */
interface SeekActions {
  /** Tells whether there is something to look back at. */
  canSeek(): boolean;
  /** Stops the needle under the finger and says where it stands. */
  grab(): number;
  /** Moves the needle along with the finger. */
  follow(share: number): void;
  /** Lets go of the needle with the speed of the finger, in shares per second. */
  letGo(velocity: number): void;
  /** Goes to the place on the track that was tapped. */
  tap(share: number): void;
}

/** Turns a finger on the picture or on the track into a way through the day. */
export function createSeekDrag(parts: CameraParts, timeline: Timeline, actions: SeekActions) {
  const drags = new Map<HTMLElement, Gesture>();
  let from = 0;

  /** Tells whether a press may move the needle: not one on a control of the app, nor on the lid. */
  const canStart = (press: PointerEvent, element: HTMLElement): boolean => {
    const target = targetOf(press);
    return (
      actions.canSeek() &&
      !!parts.track &&
      !controlIn(target, element) &&
      !target?.closest("[data-camera-lid]")
    );
  };

  /** Attaches the drag to the picture or the track. */
  const attach = (element: HTMLElement): Gesture =>
    attachDrag(element, {
      axis: "x",
      canStart: (press) => canStart(press, element),
      onStart() {
        timeline.measure();
        from = actions.grab();
      },
      onMove: ({ x }) => actions.follow(clamp(from + x / timeline.width, 0, 1)),
      onEnd: ({ vx, isCancelled }) => actions.letGo(isCancelled ? 0 : vx / timeline.width),
      onTap(press) {
        // On the picture a tap is the app's.
        if (element !== parts.track) return;
        const box = element.getBoundingClientRect();
        timeline.width = box.width || 1;
        actions.tap(clamp((press.clientX - box.left) / timeline.width, 0, 1));
      },
    });

  return {
    /** Takes a press on the picture or the track, also the one that woke up the page. */
    press(element: HTMLElement, event: PointerEvent): void {
      if (!drags.has(element)) drags.set(element, attach(element));
      drags.get(element)!.press(event);
    },
    /** Lets go of the finger, as if the system had taken it. */
    cancel(): void {
      for (const drag of drags.values()) drag.cancel();
    },
    /** Takes the drag off the picture and the track. */
    destroy(): void {
      for (const drag of drags.values()) drag.destroy();
    },
  };
}
