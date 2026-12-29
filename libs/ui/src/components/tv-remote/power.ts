import { createAnswer } from "../../utils/answer.ts";
import type { TvRemoteRootProps } from "./root-props.ts";

/** Whether the television is on, and what it was asked for. */
export interface TvPower {
  /** Whether it is on, as it said. */
  isOn(): boolean;
  /** What it was asked for and is not true yet. */
  asked(): boolean | undefined;
  /** Whether it did not answer the last time. */
  isUnanswered(): boolean;
  /** Asks it to switch on or off. The opposite of what was asked last, if there is no answer yet. */
  toggle(): void;
}

/** Reads the power from the props, and waits for what `onPowerChange` returns. */
export function createPower(
  props: Pick<TvRemoteRootProps, "value" | "asked" | "isUnanswered" | "onPowerChange">,
): TvPower {
  const answer = createAnswer<boolean>();
  const power: TvPower = {
    isOn: () => props.value ?? true,
    asked() {
      const next = props.asked ?? answer.asked();
      return next === power.isOn() ? undefined : next;
    },
    isUnanswered: () => power.asked() === undefined && (props.isUnanswered || answer.isUnanswered()),
    toggle() {
      const next = !(power.asked() ?? power.isOn());
      answer.wait(next, props.onPowerChange?.(next));
    },
  };
  return power;
}
