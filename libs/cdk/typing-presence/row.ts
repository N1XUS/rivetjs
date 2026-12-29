/** So many rows on each side can be on a screen. Rows farther away do not glide. */
const NEIGHBOURS = 20;

/** What takes the place in the list: the row, or the list item that holds only this row. */
export function placeOf(row: HTMLElement): HTMLElement {
  const item = row.parentElement?.closest<HTMLElement>("li, [role=listitem]");
  return item?.childElementCount === 1 && item.firstElementChild === row ? item : row;
}

/** The rows before and after, which glide when this one comes, grows or goes. */
export function neighboursOf(row: HTMLElement): HTMLElement[] {
  const siblings = [...(row.parentElement?.children ?? [])] as HTMLElement[];
  const rows = siblings.filter((element) => element.localName !== "script");
  const at = rows.indexOf(row);
  return rows.slice(Math.max(0, at - NEIGHBOURS), at + 1 + NEIGHBOURS).filter((element) => element !== row);
}
