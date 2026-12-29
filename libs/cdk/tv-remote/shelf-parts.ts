/** A picture by its row and its place in the row, both counted from 0. */
export interface TvPlace {
  /** Number of the row, from the top. */
  row: number;
  /** Number of the picture in its row. */
  column: number;
}

/** All rows of the shelves, from the top. */
export const rowsIn = (root: HTMLElement): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>("[data-tv-row]"),
];

/** All pictures of a row, in the order they are read. */
export const itemsIn = (row: HTMLElement | undefined): HTMLElement[] => [
  ...(row?.querySelectorAll<HTMLElement>("[data-tv-item]") ?? []),
];

/** The picture at a place, if there is one. */
export const itemAt = (root: HTMLElement, { row, column }: TvPlace): HTMLElement | undefined =>
  itemsIn(rowsIn(root)[row])[column];
