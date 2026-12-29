/** An element, or `null` where an app has left the part out. */
export type Part = HTMLElement | null;

/** The parts of a bill. The lists have one place for each person, in the order of the people. */
export interface BillParts {
  /** The bar that holds the parts, pictures and lines. */
  bar: Part;
  /** The text with the sum. */
  total: Part;
  /** The frames that end where the part of a person ends. */
  frames: Part[];
  /** The colors inside the frames. */
  colors: Part[];
  /** The pictures in the middle of the parts. */
  photos: Part[];
  /** The line before each person. */
  handles: Part[];
  /** The buttons with which somebody joins or leaves. */
  people: Part[];
  /** The texts that say what each person pays. */
  amounts: Part[];
}

/** Finds the parts as the page has them now. */
export function findParts(root: HTMLElement, ids: readonly string[]): BillParts {
  /** Finds the part with this name for each person. */
  const each = (name: string): Part[] =>
    ids.map((id) => root.querySelector<HTMLElement>(`[data-split-${name}="${CSS.escape(id)}"]`));
  const [frames, people] = [each("part"), each("person")];
  return {
    bar: root.querySelector<HTMLElement>("[data-split-bar]"),
    total: root.querySelector<HTMLElement>("[data-split-total]"),
    frames,
    colors: frames.map((frame) => within(frame, "[data-split-fill]")),
    photos: each("photo"),
    handles: each("handle"),
    people,
    amounts: people.map((person) => within(person, "[data-split-amount]")),
  };
}

/** Finds an element inside another one that may be missing. */
const within = (part: Part, selector: string): Part => part?.querySelector<HTMLElement>(selector) ?? null;

/** Tells whether two looks at the page found the same elements. */
export const isSameParts = (one: BillParts, other: BillParts): boolean => {
  const [some, others] = [allParts(one), allParts(other)];
  return some.length === others.length && some.every((part, i) => part === others[i]);
};

/** Puts all parts into one list. */
const allParts = ({ bar, total, frames, colors, photos, handles, people, amounts }: BillParts): Part[] => [
  bar,
  total,
  ...frames,
  ...colors,
  ...photos,
  ...handles,
  ...people,
  ...amounts,
];
