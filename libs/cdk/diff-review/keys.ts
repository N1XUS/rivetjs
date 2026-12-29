/** What a key does in a review: the same button of the next or the previous change, or the last answer taken back. */
export type ReviewKey = "next" | "previous" | "takeBack";

/** Says what a key does in a review, or nothing for a key that is not ours. */
export function reviewKey(event: KeyboardEvent): ReviewKey | undefined {
  if (event.isComposing || event.altKey || event.shiftKey) return undefined;
  if (event.ctrlKey || event.metaKey) return event.key.toLowerCase() === "z" ? "takeBack" : undefined;
  if (event.key === "ArrowDown") return "next";
  return event.key === "ArrowUp" ? "previous" : undefined;
}
