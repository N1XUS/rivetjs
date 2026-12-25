// Where Tabs and their `motion` meet. The effect is made before the tabs are rendered, so it runs before theirs: the module hears of a choice
// while the page still shows the old one, also when it was loaded long after the tabs.
import { effect, onCleanup, untrack } from "@rivetjs/reactivity";
import { mergeRefs } from "../interactions/merge-props.tsx";
import type { RefValue } from "../slots/index.tsx";
import type { TabListState } from "../state/tabs.ts";
import type { AttachTabsMotion } from "./motion-types.ts";

/** Starts the motion. The result is the ref of the tabs' element, around the caller's. In the browser only. */
export function startTabsMotion(attach: AttachTabsMotion, state: TabListState, ref: RefValue<HTMLDivElement> | undefined): RefValue<HTMLDivElement> {
  let root: HTMLDivElement | null = null;
  const motion = (state.motion = attach({ state, beside: state.beside!, root: () => root }));
  effect(() => {
    const key = state.selectedKey();
    untrack(() => motion.change(key));
  });
  onCleanup(() => motion.destroy());
  const own = (element: HTMLDivElement | null): void => {
    root = element;
    if (element) motion.attach(element);
  };
  return (ref ? mergeRefs(ref as never, own as never) : own) as RefValue<HTMLDivElement>;
}
