import { untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { OwnProps, SensorAlarm } from "./root-props.ts";

/** What is wrong, and what became of the last press on its button. Everything is tracked. */
export interface AlarmState {
  /** What is wrong, as the app gave it. */
  alarm: () => SensorAlarm | undefined;
  /** Whether the danger is there, over but still said, or neither. */
  phase: () => "on" | "over" | undefined;
  /** Whether water stands in the tile. */
  isFlooded: () => boolean;
  /** The action was asked, here or elsewhere, and has not answered yet. */
  isAsked: () => boolean;
  /** The action was asked, and nothing came back. */
  isUnanswered: () => boolean;
  /** Asks for the action, unless it was asked already. */
  act: () => void;
  /** Forgets the last answer: the next alarm starts without it. */
  forget: () => void;
}

/** Joins the alarm of the app with the answer to a press here. */
export function createAlarmState(props: OwnProps): AlarmState {
  const answer = createAnswer<true>();
  /** What is wrong, as the app gave it. */
  const alarm = (): SensorAlarm | undefined => props.alarm;
  /** The action was asked and has not answered yet. */
  const isAsked = (): boolean => !alarm()?.isOver && !!(alarm()?.isAsked || answer.asked());

  return {
    alarm,
    phase() {
      const now = alarm();
      if (!now) return undefined;
      return now.isOver ? "over" : "on";
    },
    isFlooded: () => alarm()?.kind === "water" && !alarm()!.isOver,
    isAsked,
    isUnanswered: () => !alarm()?.isOver && !isAsked() && !!(alarm()?.isUnanswered || answer.isUnanswered()),
    act() {
      untrack(() => {
        if (!isAsked()) answer.wait(true, props.onAlarmAction?.());
      });
    },
    forget: () => untrack(() => answer.clear()),
  } satisfies AlarmState;
}
