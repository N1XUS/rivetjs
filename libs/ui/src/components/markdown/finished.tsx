import type { MarkdownBlock } from "@rivetjs/cdk/markdown";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { markdownVariants } from "../../../styles/src/components/markdown/index.ts";
import {
  CodeBlockCode,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLanguage,
  CodeBlockRoot,
} from "../code-block/code-block.tsx";
import { drawCheckbox, drawHeading, drawItem, drawList, drawQuote, isTask } from "./elements.tsx";
import { drawInline } from "./inline.tsx";
import type { Pen } from "./inline.tsx";
import { drawWith } from "./overrides.ts";
import type { Overrides } from "./overrides.ts";
import { drawTable } from "./table.tsx";

const SLOTS = markdownVariants();

/** Creates the pen for text that is complete: plain nodes that never change. */
export function createFinishedPen(overrides: Overrides): Pen {
  const pen: Pen = {
    overrides,
    text: (read) => read(),
    // Most nodes are plain text, so they go the short way.
    inline: (read) => read().map((node) => (node.type === "text" ? node.value : drawInline(() => node, pen))),
  };
  return pen;
}

/** Draws blocks that are complete, one after the other. In a tight list the text stands without a paragraph. */
export const drawFinished = (blocks: readonly MarkdownBlock[], pen: Pen, isTight = false): Content[] =>
  blocks.flatMap((block) =>
    isTight && block.type === "paragraph" ? pen.inline(() => block.children) : drawFinishedBlock(block, pen),
  );

/** Draws one block that is complete. */
export function drawFinishedBlock(block: MarkdownBlock, pen: Pen): JSX.Element {
  const { overrides } = pen;
  const options = { isLive: false, overrides };
  switch (block.type) {
    case "heading":
      return drawHeading(
        block.level,
        pen.inline(() => block.children),
        options,
      );
    case "paragraph":
      return drawWith(
        overrides,
        "p",
        () => ({ class: SLOTS.paragraph(), children: pen.inline(() => block.children) }),
        () => <p class={SLOTS.paragraph()}>{pen.inline(() => block.children)}</p>,
      );
    case "blockquote":
      return drawQuote(() => drawFinished(block.children, pen), options);
    case "hr":
      return drawWith(
        overrides,
        "hr",
        () => ({ class: SLOTS.hr() }),
        () => <hr class={SLOTS.hr()} />,
      );
    case "code":
      return drawCodeBlock(block, overrides);
    case "table":
      return drawTable(block, pen);
    case "list": {
      const entries = block.items.map((item) =>
        drawItem(
          {
            item: () => item,
            box: isTask(item) ? drawCheckbox(() => item, overrides) : null,
            inside: () => drawFinished(item.children, pen, block.tight),
          },
          options,
        ),
      );
      return drawList(block, () => block.items, entries, overrides);
    }
  }
}

/** Draws a block of code with its colors, its language and a button that copies it. */
const drawCodeBlock = (
  { value: code, lang, closed }: Extract<MarkdownBlock, { type: "code" }>,
  overrides: Overrides,
): JSX.Element => {
  const language = lang || "plaintext";
  return drawWith(
    overrides,
    "pre",
    () => ({ class: SLOTS.codeBlock(), code, language, closed }),
    () => (
      <CodeBlockRoot class={SLOTS.codeBlock()} data-streaming={closed ? undefined : "true"}>
        <CodeBlockHeader>
          <CodeBlockLanguage language={language} />
          <CodeBlockCopyButton code={code} />
        </CodeBlockHeader>
        <CodeBlockCode code={code} language={language} />
      </CodeBlockRoot>
    ),
  );
};
