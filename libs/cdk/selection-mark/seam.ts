// Where a group of buttons and its `motion` meet. The effect is made before the buttons are rendered, so it runs before theirs: the module
// hears of a choice while the page still shows the old one, also when it was loaded long after the group.
import { effect, onCleanup, untrack } from "@rivetjs/reactivity";
import { mergeRefs } from "../interactions/merge-props.tsx";
import type { RefValue } from "../slots/index.tsx";
import { selectedKeysOf, type ToggleGroupState } from "../state/toggle-group.ts";
import type { AttachGroupMotion } from "./types.ts";

/** Starts the motion. The result is the ref of the group's element, around the caller's. In the browser only. */
export function startGroupMotion(attach: AttachGroupMotion, state: ToggleGroupState, ref: RefValue<HTMLDivElement> | undefined): RefValue<HTMLDivElement> {
  let list: HTMLDivElement | null = null;
  const motion = attach({ state, list: () => list });
  let was: string | undefined;
  effect(() => {
    const keys = JSON.stringify([...selectedKeysOf(state)]);
    if (was !== undefined && was !== keys) untrack(() => motion.change());
    was = keys;
  });
  onCleanup(() => motion.destroy());
  const own = (element: HTMLDivElement | null): void => {
    list = element;
    if (element) motion.attach(element);
  };
  return (ref ? mergeRefs(ref as never, own as never) : own) as RefValue<HTMLDivElement>;
}
