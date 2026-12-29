// The marks of a group of buttons (`ToggleButtonGroup`): one that glides when one button is chosen (a segmented control), shapes that grow out
// of each other when several can be.
import type { Gesture } from "../gestures/index.tsx";
import { selectedKeysOf } from "../state/toggle-group.ts";
import { selectionMark } from "./mark.ts";
import { selectionPatches } from "./patches.ts";
import { CHOSEN } from "./places.ts";
import { attachPull } from "./pull.ts";
import type { AttachGroupMotion, GroupMotion, MovingGroup } from "./types.ts";

export type { AttachGroupMotion, GroupMotion, MovingGroup } from "./types.ts";

export interface GroupMotionOptions {
  /** The mark jumps and cannot be pulled. Read when something moves. */
  readonly isDisabled?: boolean;
  /** Selector of the indicator inside a button. @default ".rv-SelectionIndicator" */
  readonly indicator?: string;
}

const ITEM = '[role="radio"]';

/** `motion` of `ToggleButtonGroup` with `selectionMode="single"`. */
export function attachGroupMotion(group: MovingGroup, options: GroupMotionOptions = {}): GroupMotion {
  const { state } = group;
  const isOn = (): boolean => !options.isDisabled && state.selectionMode === "single";
  const mark = selectionMark({
    list: group.list,
    items: ITEM,
    indicator: options.indicator ?? ".rv-SelectionIndicator",
    axis: () => (group.list()?.getAttribute("data-orientation") === "vertical" ? "y" : "x"),
  });
  let pull: Gesture | undefined;
  let isGone = false;
  let isWaiting = false;

  const go = (): void => {
    isWaiting = false;
    if (isGone) return;
    if (isOn()) mark.go();
    else mark.end();
  };
  return {
    attach(list) {
      pull?.destroy();
      pull = attachPull(list, group.list, mark, { items: ITEM, canPull: () => isOn() && list.getAttribute("data-orientation") !== "vertical" });
    },
    change() {
      if (isWaiting || !isOn()) return;
      isWaiting = true;
      mark.note();
      queueMicrotask(go);
    },
    destroy() {
      isGone = true;
      pull?.destroy();
      mark.end();
    },
  };
}

export interface ToggleMotionOptions {
  /** The styles change the buttons on their own. Read when something moves. */
  readonly isDisabled?: boolean;
  /** Every button stands alone: with one choice no mark glides between them, one shrinks and the other one grows. Read when something moves. */
  readonly isDetached?: boolean;
}

const BUTTON = ':is([role="radio"], [aria-pressed])';

/** `motion` of `ToggleButtonGroup` whose chosen buttons paint their background themselves. One or several can be chosen. */
export function attachToggleMotion(group: MovingGroup, options: ToggleMotionOptions = {}): GroupMotion {
  const { list, state } = group;
  const axis = () => (list()?.getAttribute("data-orientation") === "vertical" ? "y" : "x");
  const mark = selectionMark({ list, items: BUTTON, indicator: null, axis });
  const patches = selectionPatches({ list, items: BUTTON, axis });
  let next: Pick<typeof patches, "note" | "go"> | undefined;
  let isGone = false;
  return {
    attach() {},
    change() {
      if (next || options.isDisabled) return;
      const isOne = state.selectionMode === "single" && !options.isDetached && selectedKeysOf(state).size === 1;
      const isGliding = isOne && !!list()?.querySelector(BUTTON + CHOSEN);
      (isGliding ? patches : mark).end();
      next = isGliding ? mark : patches;
      next.note();
      queueMicrotask(() => {
        const now = next;
        next = undefined;
        if (!isGone) now?.go();
      });
    },
    destroy() {
      isGone = true;
      mark.end();
      patches.end();
    },
  };
}
