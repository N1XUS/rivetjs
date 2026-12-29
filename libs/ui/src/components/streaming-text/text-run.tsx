import { textGraphemes } from "@rivetjs/cdk/chat/text-reveal";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { streamingTextVariants } from "../../../styles/src/components/streaming-text/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";

const SLOTS = streamingTextVariants();

/** Props of the letters that `StreamingText` and a live `Markdown` have in common. */
interface StreamingTextRunProps {
  /** The text that is written by now, at the pace of whoever uses this. */
  content: () => string;
  /** Whether letters are being written, so that new ones fade in. */
  isRevealing: () => boolean;
  /**
   * One more class on each letter, for whoever has to find them. The motion always comes from
   * `StreamingText`.
   */
  characterClass?: string;
}

/**
 * The line behind the last letter. It takes no room and stands in the middle of the letters, whatever the
 * font.
 */
export const StreamingTextCaret = (props: {
  /** Added to our classes, and wins over them. */
  class?: string;
}): JSX.Element => (
  <span
    class={composeSlotClassName(SLOTS.caret, props.class)}
    aria-hidden="true"
    data-slot="streaming-text-caret"
  />
);

/** The letters of a text, each in an element of its own, so that a new one fades in where it stays. */
export const StreamingTextRun = (props: StreamingTextRunProps): JSX.Element => {
  const content = props.content;
  const isRevealing = props.isRevealing;
  const characterClass = composeSlotClassName(SLOTS.character, props.characterClass);
  // An append can only change the last grapheme, so all but two are kept: cutting the whole text anew is O(n²).
  let text = "",
    characters: string[] = [];
  // Per letter, whether it came while the text was written. Those from the start did not and never fade in.
  const arrived: boolean[] = [];
  /** The text cut into what people see as letters, so that emoji and letters with marks stay whole. */
  const graphemes = (): string[] => {
    const next = content();
    if (next === text) return characters;
    const count = characters.length;
    let out: string[];
    if (count >= 2 && next.length > text.length && next.slice(0, text.length) === text) {
      const from = text.length - characters[count - 1]!.length - characters[count - 2]!.length;
      out = characters.slice(0, count - 2);
      for (const character of textGraphemes(next.slice(from))) out.push(character);
    } else out = textGraphemes(next);
    text = next;
    characters = out;
    if (arrived.length > out.length) arrived.length = out.length;
    return out;
  };
  if (!untrack(isRevealing)) for (let i = untrack(graphemes).length; i-- > 0;) arrived[i] = false;
  return (
    <span data-slot="streaming-text-run">
      <For each={graphemes} by={(_character: string, index: number) => index}>
        {(character: () => string, index: () => number) => (
          <span
            class={characterClass}
            data-new={untrack(() => (arrived[index()] ??= isRevealing())) ? "true" : undefined}
          >
            {character()}
          </span>
        )}
      </For>
    </span>
  );
};
