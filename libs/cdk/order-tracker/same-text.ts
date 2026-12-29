/** Compares two texts without their spaces: two browsers, or one and the server, may put different ones into a time or an amount. */
export const isSameText = (one: string | null | undefined, other: string | null | undefined): boolean =>
  (one ?? "").replace(/\s/g, "") === (other ?? "").replace(/\s/g, "");
