/** One block of the source as a row on the page. */
export interface MarkdownRow {
  /** Names the row. A finished block is named by its text, a growing one by its place, so that it stays while it grows. */
  key: string;
  /** The text of the block in the source. */
  raw: string;
  /** Whether the letters of the block have nodes of their own, because they arrive or have arrived one by one. */
  isLive: boolean;
  /** Whether it is the last block, which can still grow and has the caret. */
  isLast: boolean;
}

/** What decides about the rows besides the text. */
interface RowSources {
  /** Whether the answer still arrives. */
  isStreaming: () => boolean;
  /** The first block whose letters have faded in, -1 without one. Later ones keep their nodes, or a fade would be cut off. */
  keptFrom: () => number;
}

/** Creates the function that makes rows of blocks. A row that has not changed stays the same object, so that nothing is done for it. */
export function createRows({
  isStreaming,
  keptFrom,
}: RowSources): (blocks: readonly string[]) => MarkdownRow[] {
  let last: MarkdownRow[] = [];
  return (blocks) => {
    const lastIsLive = isStreaming();
    const from = keptFrom();
    /** Makes the row for a block, or takes the one from before. */
    const rowOf = (raw: string, index: number): MarkdownRow => {
      const isLast = index === blocks.length - 1;
      const isLive = (lastIsLive && isLast) || (from >= 0 && index >= from);
      const before = last[index];
      const isSame = before?.raw === raw && before.isLive === isLive && before.isLast === isLast;
      return isSame ? before : { key: isLive ? `${index}:~` : `${index}:${raw}`, raw, isLive, isLast };
    };
    return (last = blocks.map(rowOf));
  };
}
