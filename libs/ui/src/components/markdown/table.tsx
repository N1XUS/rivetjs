import type { MarkdownBlock } from "@rivetjs/cdk/markdown";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { markdownVariants } from "../../../styles/src/components/markdown/index.ts";
import type { Pen } from "./inline.tsx";
import { drawWith } from "./overrides.ts";
import type { CellStyle } from "./overrides.ts";

const SLOTS = markdownVariants();

/** Draws a table in a frame that scrolls sideways, also with the keyboard. */
export function drawTable(
  { align, head, rows }: Extract<MarkdownBlock, { type: "table" }>,
  pen: Pen,
): JSX.Element {
  const { overrides } = pen;
  /** Gives the alignment of a column, if the source has one. */
  const styleOf = (column: number): CellStyle | undefined => {
    const side = align[column];
    return side ? { "text-align": side } : undefined;
  };
  const names = head.map((cell, i) =>
    drawWith(
      overrides,
      "th",
      () => ({ scope: "col", style: styleOf(i), children: pen.inline(() => cell) }),
      () => (
        <th scope="col" style={styleOf(i)}>
          {pen.inline(() => cell)}
        </th>
      ),
    ),
  );
  const lines = rows.map((row) => (
    <tr>
      {row.map((cell, i) =>
        drawWith(
          overrides,
          "td",
          () => ({ style: styleOf(i), children: pen.inline(() => cell) }),
          () => <td style={styleOf(i)}>{pen.inline(() => cell)}</td>,
        ),
      )}
    </tr>
  ));
  const parts = [
    <thead>
      <tr>{names}</tr>
    </thead>,
    <tbody>{lines}</tbody>,
  ];
  return (
    <div class={SLOTS.tableWrapper()} role="region" tabIndex={0} aria-label="Table">
      {drawWith(
        overrides,
        "table",
        () => ({ class: SLOTS.table(), children: parts }),
        () => (
          <table class={SLOTS.table()}>{parts}</table>
        ),
      )}
    </div>
  );
}
