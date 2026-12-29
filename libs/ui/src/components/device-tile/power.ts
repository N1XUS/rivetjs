import { untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { DeviceTileFace } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { DeviceTileLabels } from "./labels.ts";
import type { DeviceTileRootProps } from "./root-props.ts";

/** Whether the device is on, what it was asked for, and both in words. */
export interface DevicePower {
  /** What it was asked to be, or what is true. */
  wanted(): boolean;
  /** What it was asked to be and is not yet. */
  asked(): boolean | undefined;
  /** Whether it did not answer the last time. */
  isUnanswered(): boolean;
  /** How it stands: a question goes before what is true. */
  face(): DeviceTileFace;
  /** What it does right now, in words. */
  status(): string;
  /** How high the fill of the tile stands, 0 to 1. */
  level(): number;
  /** Words of the app, and ours for the rest. */
  labels(): DeviceTileLabels;
  /** Asks it to switch, and waits for its answer. */
  toggle(): void;
}

/** Reads the device from the props, and waits for what `onChange` returns. */
export function createDevicePower(props: DeviceTileRootProps): DevicePower {
  const answer = createAnswer<boolean>();
  /** What was asked last, also when it is true by now. */
  const question = (): boolean | undefined => props.asked ?? answer.asked();
  const power: DevicePower = {
    wanted: () => question() ?? props.value,
    asked: () => (question() === props.value ? undefined : question()),
    isUnanswered: () => power.asked() === undefined && (props.isUnanswered || answer.isUnanswered()),
    face() {
      if (power.isUnanswered()) return "unanswered";
      if (power.asked() !== undefined) return "asked";
      return props.value ? "on" : "off";
    },
    status() {
      if (power.isUnanswered()) return power.labels().unanswered;
      return props.status ?? (props.value ? power.labels().on : power.labels().off);
    },
    level() {
      if (props.progress === undefined) return Number(power.wanted());
      return Math.min(1, Math.max(0, props.progress));
    },
    labels: () => ({ ...DEFAULT_LABELS, ...props.labels }),
    toggle: () =>
      untrack(() => {
        if (props.isDisabled) return;
        const next = !power.wanted();
        answer.wait(next, props.onChange?.(next));
      }),
  };
  return power;
}
