import { attachDrag, directionOf } from "../gestures/index.tsx";
import { createAnswer } from "./answer.ts";
import { createBar } from "./bar.ts";
import { createCircle } from "./circle.ts";
import { slideKey } from "./keys.ts";
import { findPart } from "./parts.ts";
import { createThumb } from "./thumb.ts";
import type { SlideToConfirmController, SlideToConfirmOptions } from "./types.ts";

const controllers = new WeakMap<HTMLElement, SlideToConfirmController>();

/**
 * Makes a bar confirm at the end of its way. The parts are found by attribute, so any markup works (CLAUDE.md shows it). A second
 * call for the same element returns the controller that is there.
 */
export function attachSlideToConfirm(
  root: HTMLElement,
  options: SlideToConfirmOptions = {},
): SlideToConfirmController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const slider = findPart(root, "thumb");
  if (!slider) throw new Error("attachSlideToConfirm: there is no [data-slide-thumb]");

  const bar = createBar(root, slider);
  const thumb = createThumb(bar, options);
  const circle = createCircle(bar);
  const answer = createAnswer({ bar, thumb, circle, options, cancelDrag: () => drag.cancel() });
  const drag = attachDrag(slider, {
    axis: "x",
    canStart: () => answer.state === "idle" && !options.isDisabled,
    onStart: thumb.take,
    onMove: ({ x }) => thumb.drag(x),
    onEnd({ vx, isCancelled }) {
      const speed = bar.sign * vx;
      if (!isCancelled && !options.isDisabled && thumb.reaches(speed)) answer.confirm();
      else if (answer.state === "idle") thumb.back(speed);
    },
    onTap() {
      if (options.isDisabled) thumb.back();
      else if (thumb.isSentToEnd) answer.confirm();
      else thumb.hop();
    },
  });

  /** Measures again when the bar has another width while something stands in it. */
  const refit = (): void => {
    if (answer.state === "idle" || root.offsetWidth === bar.width) return;
    bar.measure();
    circle.measure(answer.state === "done");
    circle.jump();
  };
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(refit) : undefined;
  sizes?.observe(root);

  const controller: SlideToConfirmController = {
    get state() {
      return answer.state;
    },
    press(event) {
      if (slider.contains(event.target as Node)) drag.press(event);
    },
    cancel: drag.cancel,
    key(event) {
      if (answer.state !== "idle" || options.isDisabled) return;
      const key = slideKey(event, directionOf(root));
      if (!key) return;
      event.preventDefault();
      if (key !== "confirm") thumb.send(key);
      else if (thumb.isNear && !event.repeat) answer.confirm();
    },
    blur() {
      if (answer.state === "idle" && thumb.isSent) thumb.back();
    },
    confirm: answer.confirm,
    show: answer.show,
    reset: answer.reset,
    destroy() {
      answer.stop();
      drag.destroy();
      sizes?.disconnect();
      thumb.stop();
      circle.stop();
      bar.restore();
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}
