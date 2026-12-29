/** The words of a list of sources, to replace with those of your language. */
export interface ChatSourcesLabels {
  /** On the line that opens the list. @default "1 source", "4 sources" */
  count: (count: number) => string;
}

export const DEFAULT_LABELS: ChatSourcesLabels = {
  count: (count) => (count === 1 ? "1 source" : `${count} sources`),
};
