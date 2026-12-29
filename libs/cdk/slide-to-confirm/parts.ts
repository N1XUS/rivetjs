/** The parts of the bar that may be missing. */
export interface SlideParts {
  /** What the bar says at rest. */
  label: HTMLElement | null;
  /** Plain words in the label, which go under the thumb letter by letter. */
  text: HTMLElement | null;
  /** The color that the thumb leaves behind it. */
  fill: HTMLElement | null;
  /** The words on that color. */
  action: HTMLElement | null;
  /** The answer: a mark and words. */
  result: HTMLElement | null;
  /** The words of the answer. */
  resultLabel: HTMLElement | null;
  /** The small arrows that show the way. */
  hint: HTMLElement | null;
  /** The light around the thumb. */
  glow: HTMLElement | null;
}

/** Finds one part by its attribute. */
export const findPart = (root: HTMLElement, name: string): HTMLElement | null =>
  root.querySelector<HTMLElement>(`[data-slide-${name}]`);

/** Finds the parts that are there now. The app may have rendered them again since the last movement. */
export const findParts = (root: HTMLElement): SlideParts => ({
  label: findPart(root, "label"),
  text: findPart(root, "text"),
  fill: findPart(root, "fill"),
  action: findPart(root, "action"),
  result: findPart(root, "result"),
  resultLabel: findPart(root, "result-label"),
  hint: findPart(root, "hint"),
  glow: findPart(root, "glow"),
});
