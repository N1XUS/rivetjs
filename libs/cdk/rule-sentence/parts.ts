/** Finds a part by the name in its `data-rule-…` attribute, inside of an element. */
export const partIn = (from: Element, name: string): HTMLElement | null =>
  from.querySelector<HTMLElement>(`[data-rule-${name}]`);

/** All parts with a name, inside of an element. */
const partsIn = (from: Element, name: string): HTMLElement[] => [
  ...from.querySelectorAll<HTMLElement>(`[data-rule-${name}]`),
];

/** The elements of one sentence. Each is looked up when it is needed: the app draws them again. */
export interface RuleParts {
  /** Finds the first part with a name. */
  find(name: string): HTMLElement | null;
  /** All words and slots, each one piece. */
  words(): HTMLElement[];
  /** All slots of the sentence. */
  slots(): HTMLElement[];
  /** The slot with an id, if it is in the sentence. */
  slot(id: string): HTMLElement | undefined;
  /** The options of a list. */
  options(list: Element): HTMLElement[];
  /** What comes and goes with a list: its options, or what stands in a control of the app. */
  pieces(list: Element | null): HTMLElement[];
  /** The slot that is open, as the list says it. */
  openSlot(): string | null;
}

/** Finds the parts of a sentence. */
export function createParts(root: HTMLElement): RuleParts {
  const parts: RuleParts = {
    find: (name) => partIn(root, name),
    words: () => partsIn(root, "word"),
    slots: () => partsIn(root, "slot"),
    slot: (id) => parts.slots().find((slot) => slot.getAttribute("data-rule-slot") === id),
    options: (list) => partsIn(list, "option"),
    pieces(list) {
      if (!list) return [];
      const options = parts.options(list);
      return options.length ? options : ([...list.children] as HTMLElement[]);
    },
    openSlot: () => parts.find("options")?.getAttribute("data-rule-options") ?? null,
  };
  return parts;
}

/** Where the words in an element are, without the room around them. */
export const wordsIn = (element: Element): DOMRect => {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
};
