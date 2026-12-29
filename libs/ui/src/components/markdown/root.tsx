import { followText } from "@rivetjs/cdk/chat/text-reveal";
import { closeOpenMarks, createBlockSplit, parseMarkdown } from "@rivetjs/cdk/markdown";
import { computed, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { markdownVariants } from "../../../styles/src/components/markdown/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { createFinishedPen, drawFinished } from "./finished.tsx";
import { withoutRemoteImages } from "./images.tsx";
import type { Pen } from "./inline.tsx";
import { createLivePen, drawLive } from "./live.tsx";
import type { LivePen } from "./live.tsx";
import type { MarkdownComponents } from "./overrides.ts";
import { createRows } from "./rows.ts";
import type { MarkdownRow } from "./rows.ts";

const SLOTS = markdownVariants();

/** What an app passes to `Markdown` to show an answer, also while it arrives. */
export interface MarkdownProps extends Omit<ElementProps<"div">, "content"> {
  /** The Markdown text. Pass an accessor for one that still grows. It wins over `children`. */
  content?: string | (() => string);
  /** The Markdown text, written between the tags. */
  children?: string;
  /** Whether the text still arrives: open marks are closed and the caret is shown. A value or an accessor. */
  isStreaming?: boolean | (() => boolean);
  /** Letters per second. After a burst it goes faster to catch up, and 0 shows each piece at once. @default 80 */
  streamingSpeed?: number;
  /** Shows a caret behind the last letter while the text arrives. @default true */
  showCaret?: boolean;
  /** Elements of yours in place of ours, by HTML tag. Read once, when the component is created. */
  components?: MarkdownComponents;
  /**
   * Loads images from other hosts. Without it their words are shown, so that the answer of a model cannot call another server. Read
   * once, when the component is created. @default false
   */
  remoteImages?: boolean;
}

/** Shows Markdown as elements, never as HTML: tags in the text stay text and unsafe addresses are dropped. */
export const MarkdownRoot = (props: MarkdownProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "content",
    "isStreaming",
    "streamingSpeed",
    "showCaret",
    "components",
    "remoteImages",
  ]);
  /** Reads the whole text, also what is not shown yet. */
  const source = (): string => {
    const given = local.content ?? local.children;
    const text = typeof given === "function" ? given() : given;
    return typeof text === "string" ? text : "";
  };
  /** Tells whether the app says that more text will come. */
  const isArriving = (): boolean => {
    const given = local.isStreaming;
    return (typeof given === "function" ? given() : given) === true;
  };

  const canStream = typeof local.content === "function" || local.isStreaming !== undefined;
  const shown = canStream ? signal(untrack(source)) : undefined;
  const revealing = canStream ? signal(false) : undefined;
  const keptFrom = canStream ? signal(-1) : undefined;
  const speed = local.streamingSpeed;
  const split = createBlockSplit();
  if (shown && revealing && keptFrom) {
    /** Keeps the nodes of the letters from the last block on. Before the first one fades in, or old ones would do so too. */
    const keepLetters = (): void => {
      const lastBlock = Math.max(0, split(untrack(shown)).length - 1);
      const from = untrack(keptFrom);
      keptFrom.set(from < 0 ? lastBlock : Math.min(from, lastBlock));
    };
    clientEffect(
      () =>
        untrack(() =>
          followText(source, shown, {
            isStreaming: isArriving,
            speed,
            onRevealingChange(isRevealing) {
              if (isRevealing) keepLetters();
              revealing.set(isRevealing);
            },
          }),
        ),
      { when: "interaction" },
    );
  }

  /** Tells whether letters fade in right now. */
  const isRevealing = (): boolean => revealing?.() === true;
  /** Tells whether more text comes, from the app or from what waits to be shown. */
  const isStreaming = (): boolean => isArriving() || isRevealing();
  const toRows = createRows({ isStreaming, keptFrom: () => keptFrom?.() ?? -1 });
  /** Reads the rows of the text on show. Not of `source`, which would cut every piece of text twice. */
  const rows = (): MarkdownRow[] => toRows(split(shown ? shown() : source()));

  const hasCaret = local.showCaret !== false;
  const overrides = local.remoteImages ? local.components : withoutRemoteImages(local.components);
  const finished = createFinishedPen(overrides);
  return (
    <div
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="markdown"
      data-streaming={() => (isStreaming() ? "true" : undefined)}
      data-revealing={() => revealing?.() || undefined}
      {...rest}
    >
      <For each={rows} by={(row: MarkdownRow) => row.key}>
        {(row: () => MarkdownRow) => {
          const { raw, isLive } = row();
          if (!isLive) return drawFinishedRow(raw, finished);
          return drawGrowingRow({ row, isStreaming, hasCaret }, createLivePen(finished, isRevealing));
        }}
      </For>
    </div>
  );
};

/** Draws a finished block. Always as one element, because the list then has less to compare. */
function drawFinishedRow(raw: string, pen: Pen): JSX.Element {
  const nodes = drawFinished(parseMarkdown(raw), pen);
  return nodes.length === 1 ? (nodes[0] as JSX.Element) : <div class={SLOTS.tail()}>{nodes}</div>;
}

/** A block that grows, with what decides about its end. */
interface GrowingRow {
  /** Gives the block as far as it has arrived. */
  row: () => MarkdownRow;
  /** Whether more text comes, from the app or from what waits to be shown. */
  isStreaming: () => boolean;
  /** Whether the app wants a caret behind the last letter. */
  hasCaret: boolean;
}

/** Draws a block that grows. It stays on the page and only gets more letters. */
function drawGrowingRow({ row, isStreaming, hasCaret }: GrowingRow, pen: LivePen): JSX.Element {
  const blocks = computed(() => {
    const { isLast, raw } = row();
    return parseMarkdown(isLast && isStreaming() ? closeOpenMarks(raw) : raw);
  });
  /** Tells whether the caret stands in this block right now. */
  const hasCaretNow = (): boolean => hasCaret && isStreaming() && row().isLast;
  return <div class={SLOTS.tail()}>{drawLive({ read: blocks, hasCaret: hasCaretNow }, pen)}</div>;
}
