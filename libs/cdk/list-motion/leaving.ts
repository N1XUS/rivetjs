// The picture of a row that is no longer in the list, or no longer there. It is not a control: nobody can reach it, no form sends it, no
// id in it is found, and a screen reader does not know it.

import { dress, rectOf } from "./page.ts";

const NAMES = ["id", "name", "form", "for", "autofocus", "data-key", "data-collection", "data-rv-view", "data-rv-type"];

function silence(element: Element): void {
  for (const node of [element, ...element.querySelectorAll("*")]) for (const name of NAMES) if (node.hasAttribute(name)) node.removeAttribute(name);
}

/** A second copy would start something of its own: a frame, a video, a custom element. */
const isAlive = (row: Element): boolean =>
  [row, ...row.querySelectorAll("*")].some((node) => node.localName.includes("-") || /^(iframe|video|audio|object|embed)$/.test(node.localName));

/** A still copy of a row that is in the page, or null when it cannot be copied. */
export function copyOf(row: HTMLElement): HTMLElement | null {
  if (isAlive(row)) return null;
  const copy = row.cloneNode(true) as HTMLElement;
  const canvases = copy.querySelectorAll("canvas");
  if (canvases.length)
    row.querySelectorAll("canvas").forEach((canvas, i) => canvas.width && canvas.height && canvases[i]!.getContext("2d")?.drawImage(canvas, 0, 0));
  const selects = copy.querySelectorAll("select");
  if (selects.length) row.querySelectorAll("select").forEach((select, i) => (selects[i]!.selectedIndex = select.selectedIndex));
  return copy;
}

export interface Rim {
  /** The first or the last row looks different (round corners, no line). */
  isFirst: boolean;
  isLast: boolean;
}

/** The widths of the columns of a table, none for a list. */
export function columnsOf(rows: HTMLElement): number[] {
  const table = rows.localName === "tbody" ? rows.closest("table") : null;
  // The row with the most cells: a row that spans all columns says nothing about them.
  const cells = [table?.tHead?.rows[0], ...[...((rows as Partial<HTMLTableSectionElement>).rows ?? [])].slice(0, 3)].reduce(
    (best, row) => (row && row.cells.length > (best?.length ?? 0) ? row.cells : best),
    undefined as HTMLCollectionOf<HTMLTableCellElement> | undefined,
  );
  return [...(cells ?? [])].map((cell) => rectOf(cell).width);
}

/** What a box is made for. */
export interface Leaving {
  el: HTMLElement;
  w: number;
  h: number;
  /** The section of the list it stood in. */
  within?: HTMLElement | undefined;
  rim: Rim;
}

/**
 * Puts a row in a box of its own that looks like the list (same classes, same column widths, the section too) and lies over it. Only the row
 * is visible in it, so whatever the list draws itself is not there twice. The list is never touched: whoever renders it does not find a
 * foreign row in it. Where the row really stands in its box is asked afterwards (`layOver`).
 */
export function boxOf({ el: row, w, h, within, rim }: Leaving, rows: HTMLElement, columns: readonly number[]): HTMLElement {
  silence(row);
  const table = rows.localName === "tbody" ? rows.closest("table") : null;
  // A page may lay out the rows of a table as a grid or as blocks: then the columns say nothing.
  const isTable = !!table && getComputedStyle(rows).display === "table-row-group";
  const shell = (element: HTMLElement): HTMLElement => {
    const copy = element.cloneNode(false) as HTMLElement;
    silence(copy);
    return copy;
  };
  const list = shell(rows);
  const holder = within ? list.appendChild(shell(within)) : list;
  const filler = (): HTMLElement => {
    const element = document.createElement(row.localName);
    dress(element, { display: "none" });
    return element;
  };
  // `:first-child` and `:last-child` of the list keep telling the truth.
  if (!rim.isFirst) holder.append(filler());
  holder.append(row);
  if (!rim.isLast) holder.append(filler());
  let box = list;
  if (table) {
    box = shell(table);
    if (isTable) {
      const group = document.createElement("colgroup");
      for (const width of columns) dress(group.appendChild(document.createElement("col")), { width: `${width}px` });
      box.append(group);
    }
    box.append(list);
    dress(row, { height: `${h}px` });
    dress(box, { minWidth: "0", height: "auto", ...(isTable ? { tableLayout: "fixed" } : { width: `${rectOf(table).width}px` }) });
  }
  if (!isTable) {
    // A row the layout has placed itself (a virtualized list): the box is at its place.
    if (row.style.position === "absolute") dress(row, { top: "0px", left: "0px", transform: "none" });
    dress(row, { boxSizing: "border-box", width: `${w}px`, height: `${h}px`, flex: "none", minWidth: "0", maxWidth: "none" });
    if (!table) dress(box, { boxSizing: "border-box", height: "auto", minHeight: "0", maxHeight: "none", maxWidth: "none" });
  }
  for (const element of new Set([box, list, holder, row])) element.setAttribute("role", "presentation");
  box.setAttribute("aria-hidden", "true");
  box.setAttribute("data-list-leaving", "");
  box.removeAttribute("tabindex");
  box.inert = true;
  dress(row, { visibility: "visible" });
  dress(box, { position: "absolute", inset: "auto", margin: "0", overflow: "visible", pointerEvents: "none", visibility: "hidden" });
  return box;
}

export interface Lying {
  box: HTMLElement;
  row: HTMLElement;
  /** Where the row belongs, from the left and the upper edge of the window. */
  left: number;
  top: number;
}

/** Moves the boxes to where their rows are at the given places, whatever borders, paddings and margins stand between the two. */
export function layOver(all: readonly Lying[]): void {
  for (const { box } of all) dress(box, { left: "0px", top: "0px" });
  const now = all.map(({ row }) => rectOf(row));
  all.forEach(({ box, left, top }, i) => dress(box, { left: `${left - now[i]!.left}px`, top: `${top - now[i]!.top}px` }));
}
