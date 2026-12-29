import type { CalendarOpening, CalendarOpeningOptions } from "@rivetjs/cdk/calendar/opening";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";

import { opening } from "./motion-modules.ts";

/** Lets a week open to its month under the handle. A finger that is down while the module comes is taken over by it. */
export function moveOpening(
  state: AnyCalendarState,
  handle: HTMLElement,
  options: CalendarOpeningOptions,
): Pick<CalendarOpening, "change" | "destroy"> {
  let motion: CalendarOpening | undefined;
  let press: PointerEvent | undefined;
  let isGone = false;

  /** Remembers the finger that went down, for the motion to take over. */
  const keepPress = (event: PointerEvent): void => {
    press = event;
  };
  /** Forgets a finger that is up again. */
  const forgetPress = (): void => {
    press = undefined;
  };
  /** Watches for a finger as long as the module is not there. */
  const listen = (): void => {
    handle.addEventListener("pointerdown", keepPress);
    document.addEventListener("pointerup", forgetPress, true);
    document.addEventListener("pointercancel", forgetPress, true);
  };
  /** Ends the watching: the motion listens itself, or the handle is gone. */
  const stopListening = (): void => {
    handle.removeEventListener("pointerdown", keepPress);
    document.removeEventListener("pointerup", forgetPress, true);
    document.removeEventListener("pointercancel", forgetPress, true);
  };
  /** Attaches the motion once its module is there, and gives it the finger that is down. */
  const start = (): void => {
    if (isGone || !opening.loaded) return;
    motion = opening.loaded(state, handle, options);
    stopListening();
    if (press) motion.press(press);
  };

  if (opening.loaded) start();
  else {
    listen();
    if (!options.isDisabled) void opening.ask().then(start);
  }
  const standIn: Pick<CalendarOpening, "change" | "destroy"> = {
    change: () => motion?.change(),
    destroy() {
      isGone = true;
      if (!motion) stopListening();
      motion?.destroy();
    },
  };
  return standIn;
}
