import { attachHold, controlIn } from "../gestures/index.tsx";
import type { Geometry } from "./geometry.ts";
import type { Marking } from "./marking.ts";
import type { OrderBookController } from "./types.ts";

/** How long a finger rests before it slides over the levels instead of scrolling the page. */
const REST = 180;
/** How far a finger may tremble while it rests, in pixels. */
const SLACK = 6;

/** The handlers of the controller that belong to pointers and keys. */
type LadderHandlers = Pick<OrderBookController, "press" | "hover" | "key" | "destroy">;

/** Turns fingers, mouse and keys on the ladder into marks. */
export function createLadderEvents(
  ladder: HTMLElement | null,
  geometry: Geometry,
  marking: Marking,
): LadderHandlers {
  const hold =
    ladder &&
    attachHold(ladder, {
      delay: REST,
      slack: SLACK,
      // A button of an app in a row is pressed, and marks nothing.
      canStart: (event) => event.pointerType !== "mouse" && !controlIn(event.target, ladder),
      onHold(event) {
        geometry.forgetBox();
        marking.slideTo(geometry.reachAt(event));
      },
      onMove: (event) => marking.slideTo(geometry.reachAt(event)),
      onEnd(event, { isCancelled }) {
        const last = marking.over;
        marking.moveTo(null);
        if (last && event && !isCancelled) marking.keep(last);
      },
    });

  /** Keeps the level that was clicked. A click between the sides lets the kept one go. */
  function click(event: MouseEvent): void {
    if (!ladder || controlIn(event.target, ladder)) return;
    geometry.forgetBox();
    const next = geometry.reachAt(event);
    if (next || marking.isPicked()) marking.toggle(next);
  }

  const handlers: LadderHandlers = {
    press(event) {
      if (event.type === "pointerdown") hold?.press(event as PointerEvent);
      else click(event);
    },
    hover(event) {
      if (!ladder || event.pointerType !== "mouse") return;
      marking.moveTo(event.type === "pointerleave" ? null : geometry.reachAt(event));
    },
    key(event) {
      const { over } = marking;
      if (event.key === "Escape" && marking.isMarked()) {
        event.preventDefault();
        marking.letGo();
      } else if (event.key === "Enter" && over) {
        event.preventDefault();
        marking.keep(over);
      }
    },
    destroy: () => hold?.destroy(),
  };
  return handlers;
}
