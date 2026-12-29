// A short line that says how something stands: "Off", "35%", "Waiting for the lock". Used by the parts of the home set.
// - New words come by `swapText` with the preset "status": the old ones leave first, digits only slide. `isInstant`: while a finger holds
//   the value the words change at once.
// - `swapText` owns the text after the first render, so the element is bound to the first words only. `data-words` reads the live ones:
//   that read wakes this part of a resumed page.
import { stopTextSwap, swapText } from "@rivetjs/cdk/text-transition";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "./live.tsx";

/** The other attributes go to its `span`. */
export interface StatusLineProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children" | "ref"> {
  words: string;
  isInstant?: boolean;
  class?: string;
}

export const StatusLine = (props: StatusLineProps): JSX.Element => {
  const [, rest] = splitLive(props, ["class", "isInstant", "words"]);
  const line = createRef<HTMLSpanElement>();
  const first = signal(untrack(() => props.words));
  clientEffect(
    () => {
      const next = props.words;
      const node = line();
      if (!node) return;
      untrack(() => {
        if (!props.isInstant) return swapText(node, next, { animation: "status" });
        stopTextSwap(node);
        node.textContent = next;
      });
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    const node = untrack(line);
    if (node) stopTextSwap(node);
  });
  return (
    <span {...rest} ref={line} class={props.class} data-words={props.words}>
      {first()}
    </span>
  );
};
