import { tick } from "@rivetjs/cdk/gestures";
import { batch, untrack } from "@rivetjs/reactivity";

import type { Answer } from "../../utils/answer.ts";
import type { Evening } from "./evening.ts";
import type { WateringZonesRootProps } from "./root-props.ts";

/** What the start button and the app can ask the controller for. */
export interface StartStop {
  /** Start, or go on after a stop. */
  start(): void;
  /** Stops the water that runs now. */
  stop(): void;
  /** Waters although the evening is skipped. */
  waterAnyway(): void;
  /** Does what the start button says. */
  go(): void;
  /** Whether the app listens to what the button would do. */
  canGo(): boolean;
}

/** Asks the controller, and waits for its answer. `letGo` takes the finger off the axis, whose words would cover the answer. */
export function createStartStop(
  props: Pick<WateringZonesRootProps, "onStart" | "onStop" | "onWaterAnyway" | "skip">,
  evening: Evening,
  answer: Answer<"start" | "stop">,
  letGo: () => void,
): StartStop {
  /** Calls the app and waits for what it returns. */
  const ask = (what: "start" | "stop", run: (() => unknown) | undefined): void =>
    batch(() => {
      letGo();
      answer.wait(what, run?.());
    });
  /** Begins, or goes on after a stop. */
  const start = (): void => untrack(() => ask("start", props.onStart));
  /** Stops the water that runs now. */
  const stop = (): void => untrack(() => ask("stop", props.onStop));
  /** Begins an evening that was skipped. */
  const waterAnyway = (): void => untrack(() => ask("start", props.onWaterAnyway));
  const controls: StartStop = {
    start,
    stop,
    waterAnyway,
    go() {
      tick(10);
      if (untrack(evening.isRunning)) stop();
      else if (untrack(() => props.skip)) waterAnyway();
      else start();
    },
    canGo() {
      if (evening.isRunning()) return !!props.onStop;
      return !!(props.skip ? props.onWaterAnyway : props.onStart);
    },
  };
  return controls;
}
