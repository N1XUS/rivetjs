import { reducesMotion } from "../gestures/utils.ts";
import { createDust } from "./dust.ts";
import { createFingerSpeed } from "./finger-speed.ts";
import { blinkStars, hop, runShine } from "./greeting.ts";
import { FADE } from "./layer.ts";
import { createSparks } from "./sparks.ts";
import type { EffortLightController, EffortLightOptions } from "./types.ts";

/** How much of the speed of the finger the sparks take along. */
const PUSH = 0.2;

/** Lights up a slider when its last level is reached, and lets the light go when it is left. */
export function attachEffortLight(root: HTMLElement, options: EffortLightOptions): EffortLightController {
  const ground = root.closest<HTMLElement>("[data-effort-ground]") ?? root;
  const finger = createFingerSpeed(root);
  const dust = createDust(ground, options);
  const sparks = createSparks(ground, options.colors);
  let isOn = false;
  let goingBack: ReturnType<typeof setTimeout> | undefined;

  /** The stars of the line, one for each level below the last. */
  const findStars = () => root.querySelectorAll("[data-effort-star]");

  /** Somebody has reached the last level: sparks leave the thumb, line and stars answer. */
  const arrive = (): void => {
    const thumb = root.querySelector<HTMLElement>("[data-effort-thumb]");
    if (!thumb) return;
    const isRtl = getComputedStyle(root).direction === "rtl";
    sparks.burst(thumb, { push: finger.get() * PUSH, side: isRtl ? 1 : -1 });
    if (reducesMotion()) return;
    hop(thumb);
    runShine(root.querySelector<HTMLElement>("[data-effort-shine]"), isRtl);
    blinkStars(findStars());
  };

  /** Somebody has left the last level: the stars drop, and css draws the way back without fades. */
  const leave = (): void => {
    root.setAttribute("data-effort-back", "");
    clearTimeout(goingBack);
    goingBack = setTimeout(() => root.removeAttribute("data-effort-back"), FADE);
    sparks.drop([...findStars()]);
  };

  const light: EffortLightController = {
    set(next, isQuiet) {
      if (next === isOn) return;
      isOn = next;
      if (next) dust.start();
      else dust.end();
      if (!isQuiet) {
        if (next) arrive();
        else leave();
      }
      finger.reset();
    },
    destroy() {
      finger.destroy();
      clearTimeout(goingBack);
      dust.destroy();
      sparks.destroy();
    },
  };
  return light;
}
