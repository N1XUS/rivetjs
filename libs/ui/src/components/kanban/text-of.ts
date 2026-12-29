/** Turns the `data` of a list or a card into text for an attribute. An accessor stays live. */
export function textOf(data: unknown): string | (() => string) | undefined {
  if (typeof data === "function") return () => String((data as () => unknown)());
  return data === undefined ? undefined : String(data);
}
