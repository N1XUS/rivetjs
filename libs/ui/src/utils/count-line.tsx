// `StatusLine` for words with a count that runs: "8,730 of 12,480", "Deleted 23 of 214".
// - Only digits changed: they roll, all one way, and keep their speed when the next count is already there (`rollNumber`).
// - Other words come as in `StatusLine`. A part whose numbers rest for a while takes `StatusLine`: this one loads the number wheels too.
import { rollNumber, stopNumberRoll, stopTextSwap, swapText } from "@rivetjs/cdk/text-transition";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "./live.tsx";
import type { StatusLineProps } from "./status-line.tsx";

const shapeOf = (text: string): string => text.replace(/\p{Nd}+/gu, "0").replace(/0(?:[.,\s\u00a0\u202f'’]0)+/g, "0");

export const CountLine = (props: Omit<StatusLineProps, "isInstant">): JSX.Element => {
  const [, rest] = splitLive(props, ["class", "words"]);
  const line = createRef<HTMLSpanElement>();
  const first = signal(untrack(() => props.words));
  let shown = untrack(first);
  clientEffect(
    () => {
      const next = props.words;
      const node = line();
      if (!node || next === shown) return;
      const isCount = /\p{Nd}/u.test(next) && shapeOf(next) === shapeOf(shown);
      shown = next;
      untrack(() => {
        if (isCount) {
          stopTextSwap(node);
          return rollNumber(node, next, { motion: "step" });
        }
        stopNumberRoll(node);
        swapText(node, next, { animation: "status" });
      });
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    const node = untrack(line);
    if (!node) return;
    stopTextSwap(node);
    stopNumberRoll(node);
  });
  return (
    <span {...rest} ref={line} class={props.class} data-words={props.words}>
      {first()}
    </span>
  );
};
