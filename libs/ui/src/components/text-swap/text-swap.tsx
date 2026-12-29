import { stopTextSwap, swapText } from "@rivetjs/cdk/text-transition";
import type { TextAnimation, TextAnimationName } from "@rivetjs/cdk/text-transition";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { slotText } from "@rivetjs/runtime/slot";

import { textSwapVariants } from "../../../styles/src/components/text-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

/** The class of the text, made once. */
const SLOTS = textSwapVariants();

/** Props of a short text that changes with a transition. */
interface TextSwapRootProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** The text: a string, a number, or both next to each other. Of an element only its text is shown. */
  children?: Content;
  /**
   * `"blur"`: the whole text. `"letters"`: letter by letter. `"status"`: letters without blur, quicker. `"roll"`: letters turn like a
   * counter. `"pop"`: words grow in. Or a recipe: your own, or `sharedLetters` of `@rivetjs/cdk/text-transition`, where letters both
   * texts have travel to their new places.
   *
   * @default "blur"
   */
  animation?: TextAnimationName | TextAnimation;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The plain text of the children, as a text node would show it. */
function textOf(value: unknown): string {
  if (typeof value === "function") return textOf(value());
  if (Array.isArray(value)) return value.map(textOf).join("");
  if (value === null || value === undefined || typeof value === "boolean") return "";
  if (typeof value !== "object") return String(value);
  const text = slotText(value);
  return text === value
    ? ((
        value as {
          /** The text of an element, with that of everything in it. */
          textContent?: string;
        }
      ).textContent ?? "")
    : textOf(text);
}

/**
 * A short text, such as a status or the label of a button, that moves when it changes instead of blinking.
 */
const TextSwapRoot = (props: TextSwapRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["animation", "children", "class", "ref"]);
  /** The text as it is now, also when it is live. */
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
    <span
      data-slot="text-swap"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-empty={text() === "" ? "true" : undefined}
    >
      {first()}
    </span>
  );
};

export { TextSwapRoot };
export type { TextSwapRootProps };
