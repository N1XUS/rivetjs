/** The parts of a card. Any of them may be missing, or come later. */
export interface CardParts {
  /** Has the perspective, and takes the finger. */
  stage: HTMLElement | null;
  /** The only part that turns. */
  body: HTMLElement | null;
  /** The face that is seen at first. */
  front: HTMLElement | null;
  /** The face with the details. */
  back: HTMLElement | null;
}

/** Finds the parts of a card as they are right now. */
export function findParts(root: HTMLElement): CardParts {
  /** Finds one part, `null` when an app has left it out. */
  const part = (selector: string): HTMLElement | null => root.querySelector<HTMLElement>(selector);
  return {
    stage: part("[data-card-stage]"),
    body: part("[data-card-body]"),
    front: part('[data-card-face="front"]'),
    back: part('[data-card-face="back"]'),
  };
}
