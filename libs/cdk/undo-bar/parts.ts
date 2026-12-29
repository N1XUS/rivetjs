import { ownPart } from "../gestures/index.tsx";

/** The parts of a row that are there from the start. Ring and button are looked up at every use: the app may exchange them. */
export interface UndoBarParts {
  /** The surface behind both, cut to the shape of the bar. */
  skin: HTMLElement;
  /** The row as it was. */
  content: HTMLElement;
  /** The bar, as wide as what is in it. */
  pill: HTMLElement;
  /** Where screen readers are told what happened. */
  status: HTMLElement | null;
}

/** Finds a part of this row by its name, and never one of a row inside it. */
export const partOf = <T extends Element = HTMLElement>(root: HTMLElement, name: string): T | null =>
  ownPart<T>(root, "[data-undo-bar]", `[data-undo-${name}]`);

/** Finds the parts of a row. One the app has forgotten is an error with its name. */
export const findParts = (root: HTMLElement): UndoBarParts => {
  /** Finds a part the app has to bring. */
  const need = (name: string): HTMLElement => {
    const element = partOf(root, name);
    if (!element) throw new Error(`undo-bar: no [data-undo-${name}] in the row`);
    return element;
  };
  return {
    skin: partOf(root, "skin")!,
    content: need("content"),
    pill: need("pill"),
    status: partOf(root, "status"),
  };
};

/** What takes the place in the list: the `li` around the row when the row is its only child. */
export const itemOf = (row: HTMLElement): HTMLElement => {
  const item = row.closest<HTMLElement>("li, [role=listitem], [role=row]");
  if (!item || item === row) return row;
  return item.childElementCount === 1 && item.firstElementChild === row ? item : row;
};

/** The other rows of the list, in their order. */
export const othersOf = (row: HTMLElement): HTMLElement[] => {
  const item = itemOf(row);
  const all = [...(item.parentElement?.children ?? [])] as HTMLElement[];
  return all.filter((element) => element !== item);
};
