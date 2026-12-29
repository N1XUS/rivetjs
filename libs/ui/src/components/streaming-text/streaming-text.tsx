import { followText } from "@rivetjs/cdk/chat/text-reveal";
import { signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, Show } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { streamingTextVariants } from "../../../styles/src/components/streaming-text/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StreamingTextCaret, StreamingTextRun } from "./text-run.tsx";

const SLOTS = streamingTextVariants();

/** Props of a text that is written while it arrives. */
interface StreamingTextProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children" | "content"> {
  /** The whole text so far. Append to it while it arrives: only what is added is written letter by letter. */
  content: string | (() => string);
  /**
   * Whether more text may come: a value or an accessor. The letters still waiting are written after the end
   * too.
   *
   * @default false
   */
  isStreaming?: boolean | (() => boolean);
  /**
   * Letters per second, more of them after a large burst. `0` shows everything at once. Read once.
   *
   * @default 80
   */
  speed?: number;
  /** Shows a line behind the last letter until the text is complete. @default true */
  showCaret?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Text that arrives in bursts and is written letter by letter, where each letter will stay. */
const StreamingTextRoot = (props: StreamingTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["content", "isStreaming", "speed", "showCaret", "class"]);
  /** The whole text that has arrived so far. */
  const source = (): string => {
    const value = local.content;
    return typeof value === "function" ? value() : value;
  };
  /** Whether more text may come. */
  const streaming = (): boolean => {
    const value = local.isStreaming;
    return (typeof value === "function" ? value() : value) === true;
  };
  const displayed = signal(untrack(source));
  const revealing = signal(false);
  const speed = local.speed;
  clientEffect(
    () =>
      untrack(() =>
        followText(source, displayed, {
          isStreaming: streaming,
          speed,
          /** Keeps the line and `data-revealing` until the last letter is written. */
          onRevealingChange: (value) => revealing.set(value),
        }),
      ),
    {
      when: "interaction",
    },
  );
  return (
    <span
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="streaming-text"
      data-revealing={() => {
        // A write to the text wakes its pacing on a resumed page only if this binding reads it.
        source();
        return revealing() || undefined;
      }}
      {...rest}
    >
      <StreamingTextRun content={displayed} isRevealing={revealing} />
      <Show when={() => local.showCaret !== false && (streaming() || revealing())}>
        <StreamingTextCaret />
      </Show>
    </span>
  );
};

export { StreamingTextRoot };
export type { StreamingTextProps };
