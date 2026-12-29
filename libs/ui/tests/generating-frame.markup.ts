// The parts of a GeneratingFrame's first render, in order. The server suite and the DOM suite both compare against this
// list: a part that only one side renders would be thrown away and rendered again on a resumed page.
export const FIRST_RENDER = {
  generating: ["generating-frame", "generating-frame-content", "generating-frame-field", "generating-frame-chip", "generating-frame-status"],
  done: ["generating-frame", "generating-frame-content"],
  error: ["generating-frame", "generating-frame-content", "generating-frame-field", "generating-frame-error", "generating-frame-status"],
};
/** Every `data-slot` that starts with `generating-frame` in a markup string. */
export const partsOf = (html: string): string[] => [...html.matchAll(/data-slot="(generating-frame[^"]*)"/g)].map((match) => match[1]!);
