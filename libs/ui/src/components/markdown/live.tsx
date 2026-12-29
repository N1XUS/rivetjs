import type { MarkdownBlock, MarkdownInline, MarkdownListItem } from "@rivetjs/cdk/markdown";
import { For, Show } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { markdownVariants } from "../../../styles/src/components/markdown/index.ts";
import { CodeBlockHeader, CodeBlockLanguage, CodeBlockRoot } from "../code-block/code-block.tsx";
import { StreamingTextCaret, StreamingTextRun } from "../streaming-text/text-run.tsx";
import { drawCheckbox, drawHeading, drawItem, drawList, drawQuote, isTask } from "./elements.tsx";
import { drawFinishedBlock } from "./finished.tsx";
import { drawInline } from "./inline.tsx";
import type { Pen } from "./inline.tsx";
import { drawWith } from "./overrides.ts";

const SLOTS = markdownVariants();

/** One kind of block, such as `BlockOf<"code">`. */
type BlockOf<Type extends MarkdownBlock["type"]> = Extract<MarkdownBlock, Record<"type", Type>>;

/** A pen that also knows how to draw the blocks that only change as a whole. */
export interface LivePen extends Pen {
  /** The pen for tables, rules and code that is complete. */
  readonly finished: Pen;
}

/**
 * Creates the pen for text that still arrives. New letters are added behind the old ones, whose nodes stay as they are.
 * `isRevealing` tells whether a letter that comes now fades in.
 */
export function createLivePen(finished: Pen, isRevealing: () => boolean): LivePen {
  const pen: LivePen = {
    overrides: finished.overrides,
    finished,
    text: (read) => (
      <StreamingTextRun content={read} isRevealing={isRevealing} characterClass={SLOTS.character()} />
    ),
    inline: (read) => (
      <For each={read} by={inlineKey}>
        {(node: () => MarkdownInline) => drawInline(node, pen)}
      </For>
    ),
  };
  return pen;
}

/** Names a piece of a line by its place, so that it stays while it grows. An image is drawn again when it changes. */
const inlineKey = (node: MarkdownInline, index: number): string =>
  `${index}:${node.type}${node.type === "image" ? JSON.stringify(node) : ""}`;

/** Blocks that still arrive, with what depends on where they stand. */
interface LiveBlocks {
  /** Gives the blocks as far as they have arrived. */
  read: () => readonly MarkdownBlock[];
  /** Whether the caret stands at the end of the last block. */
  hasCaret: () => boolean;
  /** Whether they stand in a list without empty lines, where text has no paragraph. */
  isTight?: boolean;
}

/** Draws blocks that still arrive. Each keeps its element until it becomes another kind of block. */
export const drawLive = ({ read, hasCaret, isTight = false }: LiveBlocks, pen: LivePen): JSX.Element => (
  <For each={read} by={blockKey}>
    {(block: () => MarkdownBlock, index: () => number) =>
      drawLiveBlock(
        { read: block, hasCaret: () => hasCaret() && index() === read().length - 1, isTight },
        pen,
      )
    }
  </For>
);

/** Names a block by its place and kind. Tables and complete code are drawn again when they change. */
function blockKey(block: MarkdownBlock, index: number): string {
  const isAtomic = block.type === "table" || (block.type === "code" && block.closed);
  return `${index}:${kindOf(block)}${isAtomic ? JSON.stringify(block) : ""}`;
}

/** Says what makes a block need another element, such as the level of a heading. */
function kindOf(block: MarkdownBlock): string {
  switch (block.type) {
    case "heading":
      return `h${block.level}`;
    case "list":
      return `${block.ordered ? `ol:${block.start}` : "ul"}:${block.tight}`;
    case "code":
      return block.closed ? "code" : "fence";
    default:
      return block.type;
  }
}

/** One block that still arrives. */
interface LiveBlock {
  /** Gives the block as far as it has arrived. Its kind never changes. */
  read: () => MarkdownBlock;
  /** Whether the caret stands at the end of this block. */
  hasCaret: () => boolean;
  /** Whether it stands in a list without empty lines. */
  isTight: boolean;
}

/** Draws one block that still arrives. */
function drawLiveBlock({ read, hasCaret, isTight }: LiveBlock, pen: LivePen): JSX.Element {
  const { overrides } = pen;
  const options = { isLive: true, overrides };
  const first = read();
  /** Reads the words of a heading or a paragraph. */
  const line = (): readonly MarkdownInline[] => {
    const block = read();
    return block.type === "heading" || block.type === "paragraph" ? block.children : [];
  };
  switch (first.type) {
    case "heading":
      return drawHeading(first.level, [pen.inline(line), drawCaret(hasCaret)], options);
    case "paragraph":
      return isTight ? drawTightText(line, hasCaret, pen) : drawParagraph(line, hasCaret, pen);
    case "blockquote": {
      /** Reads the blocks inside the quote. */
      const quoted = (): readonly MarkdownBlock[] => (read() as BlockOf<"blockquote">).children;
      return drawQuote(() => drawLive({ read: quoted, hasCaret }, pen), options);
    }
    case "list":
      return drawLiveList(first, { read, hasCaret }, pen);
    case "code":
      if (!first.closed) return drawOpenCode(first.lang, { read, hasCaret }, pen);
  }
  // A rule, a table or complete code: small, or drawn as a whole.
  return drawFinishedBlock(first, pen.finished);
}

/** Draws the text of a list entry. One element around it, so that its row keeps its nodes. */
const drawTightText = (
  line: () => readonly MarkdownInline[],
  hasCaret: () => boolean,
  pen: Pen,
): JSX.Element => (
  <span>
    {pen.inline(line)}
    {drawCaret(hasCaret)}
  </span>
);

/** Draws a paragraph that still arrives. */
function drawParagraph(
  line: () => readonly MarkdownInline[],
  hasCaret: () => boolean,
  pen: Pen,
): JSX.Element {
  const classes = `${SLOTS.paragraph()} ${SLOTS.live()}`;
  return drawWith(
    pen.overrides,
    "p",
    () => ({ class: classes, children: [pen.inline(line), drawCaret(hasCaret)] }),
    () => (
      <p class={classes}>
        {pen.inline(line)}
        {drawCaret(hasCaret)}
      </p>
    ),
  );
}

/** Draws a list whose entries still arrive. */
function drawLiveList(
  first: BlockOf<"list">,
  { read, hasCaret }: Pick<LiveBlock, "read" | "hasCaret">,
  pen: LivePen,
): JSX.Element {
  const { overrides } = pen;
  /** Reads the entries that have arrived. */
  const items = (): readonly MarkdownListItem[] => (read() as BlockOf<"list">).items;
  const entries = (
    <For each={items} by={(_item: MarkdownListItem, index: number) => index}>
      {(item: () => MarkdownListItem, index: () => number) => {
        const box = <Show when={() => isTask(item())}>{() => drawCheckbox(item, overrides)}</Show>;
        const blocks: LiveBlocks = {
          read: () => item().children,
          hasCaret: () => hasCaret() && index() === items().length - 1,
          isTight: first.tight,
        };
        return drawItem({ item, box, inside: () => drawLive(blocks, pen) }, { isLive: true, overrides });
      }}
    </For>
  );
  return drawList(first, items, entries, overrides);
}

/** Draws code whose closing fence is missing: plain letters in the frame of the code block, without colors. */
function drawOpenCode(
  lang: string,
  { read, hasCaret }: Pick<LiveBlock, "read" | "hasCaret">,
  pen: Pen,
): JSX.Element {
  const classes = `${SLOTS.codeBlock()} ${SLOTS.live()}`;
  const language = lang || "plaintext";
  /** Reads the code that has arrived. */
  const code = (): string => (read() as BlockOf<"code">).value;
  return drawWith(
    pen.overrides,
    "pre",
    () => ({
      class: classes,
      /** Gives the code that has arrived, so an element of yours can grow. */
      get code() {
        return code();
      },
      language,
      closed: false,
    }),
    () => (
      <CodeBlockRoot class={classes} data-streaming="true">
        <CodeBlockHeader>
          <CodeBlockLanguage language={language} />
        </CodeBlockHeader>
        <div class="code-block__code" data-slot="code-block-code">
          <pre class="code-block__pre">
            <code>
              {pen.text(code)}
              {drawCaret(hasCaret)}
            </code>
          </pre>
        </div>
      </CodeBlockRoot>
    ),
  );
}

/** Draws the caret behind the last letter, for as long as `isShown` says so. */
const drawCaret = (isShown: () => boolean): JSX.Element => (
  <Show when={isShown}>
    <StreamingTextCaret class={SLOTS.caret()} />
  </Show>
);
