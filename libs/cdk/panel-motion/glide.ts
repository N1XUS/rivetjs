// One tooltip for many small things: the days of a year, the points of a graph. Its words change at once, because they are read while the
// pointer runs over them, and the box glides to the next place. (`attachTooltipMotion` is for buttons: there the words change on the way.)
import { pairValue } from "../gestures/pair.ts";
import { paced, scaleOf } from "./layers.ts";

/** There after about 160 ms, as a tooltip that goes to the next button. */
const PACE = paced(34);
/** Further away it is not the same thing any more: it stands there at once. */
const NEAR = 320;

export interface Glide {
  /** `place` puts the panel (and its words) where it belongs; it is seen going there from where it is seen now. */
  move(place: () => void): void;
  destroy(): void;
}

/** Moves with `translate`, so `transform` stays free for the motion that opens and closes the panel. */
export function attachGlide(panel: HTMLElement): Glide {
  const own = panel.style.translate;
  const way = pairValue([0, 0], {
    pose: (x, y) => [[panel, { translate: x || y ? `${x.toFixed(2)}px ${y.toFixed(2)}px` : own }]],
    precision: () => 1,
  });
  const middle = (): [number, number] => {
    const { left, top, width, height } = panel.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
  };
  return {
    move(place) {
      const [x, y] = middle();
      const velocity = way.velocity();
      way.set(0, 0);
      place();
      const [nextX, nextY] = middle();
      const scale = scaleOf(panel);
      // From where the next frame would show it: from "now" it stands still for a frame with every new place, half the time in a quick sweep.
      const [dx, dy] = [(x - nextX) / scale + velocity[0] / 60, (y - nextY) / scale + velocity[1] / 60];
      if (Math.hypot(dx, dy) > NEAR || (!dx && !dy)) return;
      way.set(dx, dy);
      way.to([0, 0], { ...PACE, velocity });
    },
    destroy: () => way.set(0, 0),
  };
}
