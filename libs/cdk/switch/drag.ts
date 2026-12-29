// A switch that is pulled over with the finger. The app's stylesheet draws it from `--switch-at` (0 off, 1 on) on the track: under the
// finger it says where the finger has the thumb, let go a spring with the speed of the finger takes it to its end. One number, so that
// whatever is drawn from it, place and colour, is of the same moment. `data-at` says which end is nearer.
import { attachDrag } from "../gestures/drag.ts";
import { springValue } from "../gestures/spring.ts";
import type { Gesture } from "../gestures/touch.ts";
import { clamp, directionOf } from "../gestures/utils.ts";

export interface SwitchDragOptions {
  /** Read at each press. `undefined`: this switch cannot be pulled now. */
  parts: () => { track: HTMLElement; thumb: HTMLElement } | undefined;
  isSelected: () => boolean;
  /** The finger let go nearer to the other end, or flicked the thumb there. */
  onChange: (isSelected: boolean) => void;
}

/** Pixels around the track that belong to it: a finger is thicker than a switch. */
const REACH = 12;
/** A flick counts for as far as it would come in this time, in seconds. */
const THROW = 0.09;
/** What the spring swings past the end presses the thumb against the end: never more than this share of its width. */
const SQUEEZE = 0.16;

/** `element`: the label of the switch. A press that does not start on the track is left alone. */
export function attachSwitchDrag(element: HTMLElement, { parts, isSelected, onChange }: SwitchDragOptions): Gesture {
  let track: HTMLElement;
  let side = 1;
  /** A zoomed page: pixels of the screen for one of the stylesheet. */
  let scale = 1;
  let from = 0;
  let at = 0;
  /** How far the thumb goes, in pixels, and its width, while it flies. */
  let way = 1;
  let width = 1;
  let thumb: HTMLElement;

  const flight = springValue(0, {
    precision: 0.01,
    draw(value) {
      track.style.setProperty("--switch-at", String(clamp(value, 0, 1)));
      const over = Math.max(-value, value - 1) * way;
      const most = width * SQUEEZE;
      const press = over > 0 ? most * (1 - Math.exp(-over / most)) : 0;
      thumb.style.transform = press ? `translateX(${(press * (value > 1 ? side : -side)) / 2}px) scaleX(${1 - press / width})` : "";
    },
  });
  /** The stylesheet has it again: at rest, in another hand, or because the switch was turned meanwhile. */
  const land = (): void => {
    element.removeEventListener("change", land);
    flight.stop();
    if (!track) return;
    delete track.dataset.released;
    track.style.removeProperty("--switch-at");
    thumb.style.transform = "";
    for (const each of [track, thumb]) if (!each.getAttribute("style")) each.removeAttribute("style");
  };
  /** How far the thumb can go now: it may still be growing under the finger. The gap at the ends is the one above the thumb. */
  const room = (): number => Math.max(1, track.offsetWidth - thumb.offsetWidth - (track.offsetHeight - thumb.offsetHeight));

  const put = (value: number): void => {
    at = clamp(value, 0, 1);
    track.style.setProperty("--switch-at", String(at));
    track.dataset.at = at > 0.5 ? "on" : "off";
  };

  return attachDrag(element, {
    axis: "x",
    threshold: 4,
    canStart({ clientX, clientY }) {
      const found = parts();
      if (!found) return false;
      const box = found.track.getBoundingClientRect();
      return clientX > box.left - REACH && clientX < box.right + REACH && clientY > box.top - REACH && clientY < box.bottom + REACH;
    },
    onStart() {
      const found = parts()!;
      // Also in flight it is taken where it is seen.
      const box = found.track.getBoundingClientRect();
      const now = found.thumb.getBoundingClientRect();
      land();
      ({ track, thumb } = found);
      side = directionOf(track);
      scale = box.width / track.offsetWidth || 1;
      const gap = (box.height - now.height) / 2;
      from = ((side > 0 ? now.left - box.left : box.right - now.right) - gap) / scale / room();
      track.dataset.dragging = "";
      put(from);
    },
    onMove: ({ x }) => put(from + (side * x) / scale / room()),
    onEnd({ vx, isCancelled }) {
      way = room();
      width = thumb.offsetWidth || 1;
      const velocity = (side * vx) / scale / way;
      const isOn = isCancelled ? isSelected() : at + velocity * THROW > 0.5;
      track.dataset.released = "";
      delete track.dataset.dragging;
      delete track.dataset.at;
      if (isOn !== isSelected()) onChange(isOn);
      flight.set(at);
      flight.to(isSelected() ? 1 : 0, { velocity, stiffness: 520, damping: 34, onRest: land });
      if (flight.isMoving) element.addEventListener("change", land);
    },
  });
}
