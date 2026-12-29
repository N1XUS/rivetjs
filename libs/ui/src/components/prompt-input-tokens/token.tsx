import { promptTokenRanges } from "@rivetjs/cdk/chat";
import type { PromptSegment, PromptTokenSegment } from "@rivetjs/cdk/chat";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { PromptInputContext } from "../prompt-input/context.ts";
import { PromptInputTokensContext } from "./context.tsx";

const SLOTS = promptInputVariants();

/** Props of one piece of the text, as the function child of `TokenInput` gets them. */
export interface PromptInputTokenProps {
  /** The segment (accessor, as `TokenInput`'s render function receives it). */
  segment: () => PromptSegment;
  /** Place of the segment among all of them (accessor). */
  index: () => number;
  /** Added to the classes of a token, and wins over them. */
  class?: string;
}

/** One segment of the field's mirror: plain text, or a token pill (`data-token`, `data-selected`, `data-disabled`). */
export const PromptInputToken = (props: PromptInputTokenProps): JSX.Element => {
  const tokens = useContext(PromptInputTokensContext);
  const composer = useContext(PromptInputContext);
  const { index, segment } = props;
  /** Gives the segment if it is a token and not plain text. */
  const token = (): PromptTokenSegment | undefined => {
    const now = segment();
    return now.type === "token" ? now : undefined;
  };
  /** Tells whether a part of the token is selected. */
  const selected = (): string | undefined => {
    if (!tokens || !token()) return undefined;
    const [start, end] = tokens.selection();
    if (start === end) return undefined;
    const range = promptTokenRanges(tokens.value()).find((item) => item.index === index());
    return range && start < range.end && end > range.start ? "true" : undefined;
  };
  return (
    <span
      class={token() ? composeSlotClassName(SLOTS.token, props.class) : undefined}
      data-segment=""
      data-token={token() ? token()!.trigger || "" : undefined}
      data-value={token()?.value}
      data-selected={selected()}
      data-disabled={token() && composer.disabled?.() ? "true" : undefined}
    >
      {segment().text}
    </span>
  );
};
