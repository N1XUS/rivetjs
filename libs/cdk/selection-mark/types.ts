// What a group and the module that moves its mark say to each other. Types only: a group without `motion` loads nothing.
import type { ToggleGroupState } from "../state/toggle-group.ts";

export interface MovingGroup {
  readonly state: ToggleGroupState;
  readonly list: () => HTMLElement | null | undefined;
}

export interface GroupMotion {
  /** The box the buttons are in is there. */
  attach(list: HTMLElement): void;
  /** Right before the buttons change to another choice. */
  change(): void;
  destroy(): void;
}

/** `motion` of `ToggleButtonGroup`: `attachGroupMotion` from `@rivetjs/cdk/selection-mark`, or a function that calls it with options. */
export type AttachGroupMotion = (group: MovingGroup) => GroupMotion;
