/** What a key does to the thumb: a step, a way to one of the ends, or the answer. */
export type SlideKey = "forward" | "back" | "start" | "end" | "confirm";

const KEYS: Partial<Record<string, SlideKey>> = {
  ArrowUp: "forward",
  ArrowDown: "back",
  Home: "start",
  End: "end",
  Enter: "confirm",
  " ": "confirm",
};

/** Says what a key does. `sign` is the way of the thumb: `-1` when it goes to the left. */
export function slideKey(event: KeyboardEvent, sign: 1 | -1): SlideKey | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined;
  if (event.key === "ArrowRight") return sign === 1 ? "forward" : "back";
  if (event.key === "ArrowLeft") return sign === 1 ? "back" : "forward";
  return KEYS[event.key];
}
