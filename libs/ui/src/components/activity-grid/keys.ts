/** Keys that lead from one day to another. */
export const MOVE_KEYS = /^(Arrow(Up|Down|Left|Right)|Page(Up|Down)|Home|End)$/;

const CELL = "[role=gridcell]";
/** Weeks that Page Up and Page Down go, about a month. */
const PAGE = 4;

/** Finds the day that an event came from, `null` between the days. */
export const cellOf = (target: EventTarget | null): HTMLElement | null =>
  (target as Element | null)?.closest?.<HTMLElement>(CELL) ?? null;

/** Finds where a key leads from `cell`: nothing, a day, or the weekday name beside a first week that begins later. */
export function targetOf(event: KeyboardEvent, cell: HTMLElement): Element | null | undefined {
  const row = cell.parentElement!;
  const isFar = event.ctrlKey || event.metaKey;
  switch (event.key) {
    case "ArrowUp":
      return besideOf(cell, row.previousElementSibling);
    case "ArrowDown":
      return besideOf(cell, row.nextElementSibling);
    case "ArrowLeft":
      return weeksFrom(cell, isRtl(cell) ? 1 : -1);
    case "ArrowRight":
      return weeksFrom(cell, isRtl(cell) ? -1 : 1);
    case "PageUp":
      return weeksFrom(cell, -PAGE);
    case "PageDown":
      return weeksFrom(cell, PAGE);
    case "Home":
      return isFar ? daysAround(cell)[0] : weeksFrom(cell, -Infinity);
    case "End":
      return isFar ? daysAround(cell).at(-1) : weeksFrom(cell, Infinity);
  }
  return undefined;
}

/** Tells whether the grid runs from right to left, which turns the arrows around. */
const isRtl = (cell: HTMLElement): boolean => getComputedStyle(cell).direction === "rtl";

/** Finds the element in the same column of another row. Every row has the same columns, so a column is an index. */
const besideOf = (cell: HTMLElement, row: Element | null): Element | undefined =>
  row?.children[[...cell.parentElement!.children].indexOf(cell)];

/** Finds the same weekday some weeks later or earlier, and stops at the ends of the row. */
function weeksFrom(cell: HTMLElement, weeks: number): Element | undefined {
  const cells = [...cell.parentElement!.querySelectorAll(CELL)];
  return cells[Math.max(0, Math.min(cells.length - 1, cells.indexOf(cell) + weeks))];
}

/** Lists all days of the grid around `cell`, oldest first. */
const daysAround = (cell: HTMLElement): HTMLElement[] =>
  [...cell.parentElement!.parentElement!.querySelectorAll<HTMLElement>(CELL)].sort((a, b) =>
    a.dataset.date! < b.dataset.date! ? -1 : 1,
  );
