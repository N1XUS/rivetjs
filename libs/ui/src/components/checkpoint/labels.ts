/** The words of a checkpoint. Each one that is missing stays English. */
export interface CheckpointLabels {
  /** On the line, when it was saved. `time` is missing without a `time`. @default "Saved at 14:02" */
  saved: (time: string | undefined) => string;
  /** On the line while the later messages are folded. @default "3 messages set aside" */
  aside: (count: number | undefined) => string;
  /** On the button that sets the later messages aside. @default "Go back here" */
  goBack: string;
  /** On the button that unfolds the later messages again. @default "Bring back" */
  bringBack: string;
}

export const DEFAULT_LABELS: CheckpointLabels = {
  saved: (time) => (time ? `Saved at ${time}` : "Saved"),
  aside: (count) => {
    if (count === undefined) return "Later messages set aside";
    return count === 1 ? "1 message set aside" : `${count} messages set aside`;
  },
  goBack: "Go back here",
  bringBack: "Bring back",
};
