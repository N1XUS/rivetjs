// TextSwap: a short text that changes with a transition. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Motion = `@rivetjs/cdk/text-transition` `swapText`: it owns the text node after the first render, so the node is bound to the
//   first text only (`first`, part of the server record: a resumed page starts from what the server printed).
// - `data-empty` reads the live text: that read is what wakes this part of a resumed page when the text changes. Nothing runs
//   before that.
import { stopTextSwap, swapText } from "@rivetjs/cdk/text-transition";
import type { TextAnimation, TextAnimationName } from "@rivetjs/cdk/text-transition";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { slotText } from "@rivetjs/runtime/slot";

import { textSwapVariants } from "../../../styles/src/components/text-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = textSwapVariants();

interface TextSwapRootProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** The text: a string, a number, or both next to each other. Elements are read as their text. */
  children?: Content;
  /**
   * `"blur"`: the whole text. `"letters"`: letter by letter. `"status"`: letters without blur, quicker. `"roll"`: letters turn like a
   * counter. `"pop"`: words grow in. Or a recipe: your own, or `sharedLetters` of `@rivetjs/cdk/text-transition`, where letters both
   * texts have travel to their new places.
   *
   * @default "blur"
   */
  animation?: TextAnimationName | TextAnimation;
  class?: string;
}

/** Plain text of children: what a text node would show. */
function textOf(value: unknown): string {
  if (typeof value === "function") return textOf(value());
  if (Array.isArray(value)) return value.map(textOf).join("");
  if (value === null || value === undefined || typeof value === "boolean") return "";
  if (typeof value !== "object") return String(value);
  const text = slotText(value);
  return text === value ? ((value as { textContent?: string }).textContent ?? "") : textOf(text);
}

const TextSwapRoot = (props: TextSwapRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["animation", "children", "class"]);
  const text = () => textOf(local.children);
  const first = signal(untrack(text));
  const element = createRef<HTMLSpanElement>();
  clientEffect(
    () => {
      const next = text();
      const node = element();
      if (node) untrack(() => swapText(node, next, { animation: local.animation }));
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    const node = untrack(element);
    if (node) stopTextSwap(node);
  });
  return (
    <span {...rest} ref={element} class={composeSlotClassName(SLOTS.base, local.class)} data-empty={text() === "" ? "true" : undefined} data-slot="text-swap">
      {first()}
    </span>
  );
};

export { TextSwapRoot };
export type { TextSwapRootProps };
