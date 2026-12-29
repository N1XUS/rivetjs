/** A place in the box around the row, in pixels. */
export interface CountBox {
  /** Distance from the left edge of the box around. */
  left: number;
  /** Width without the scale of the message. */
  width: number;
  /** Distance from the upper edge of the row itself. */
  top: number;
  /** Height without the scale of the message. */
  height: number;
}

/** One reaction in the row, and where it stood. */
export interface SeenCount {
  /** The element of the reaction, which may be gone by now. */
  element: HTMLElement;
  /** Where the reaction stood when the row was read. */
  box: CountBox;
}

/** The mark behind the reaction that is yours. */
export interface SeenPlate {
  /** The reaction the mark is in. */
  id: string;
  /** Where the mark stood when the row was read. */
  box: CountBox;
}

/** How a row of reactions looked at one moment. */
export interface RowPicture {
  /** The element that holds all reactions. */
  row: HTMLElement;
  /** The element around the row, which is there also without one. */
  parent: HTMLElement;
  /** Where the shape around all reactions stood. */
  pill: CountBox;
  /** The reactions by their id, in the order of the page. */
  counts: Map<string, SeenCount>;
  /** The mark behind the reaction that is yours, if you have one. */
  plate: SeenPlate | undefined;
}

/** Selects each reaction that has a number. */
export const COUNT = "[data-reaction-count]";

/** Reads where everything in a row stands, whatever moves or scales the message around it. */
export function readRow(row: HTMLElement): RowPicture {
  const parent = row.parentElement!;
  const base = parent.getBoundingClientRect();
  const scale = base.width / parent.offsetWidth || 1;
  const rowTop = row.getBoundingClientRect().top;

  /** Measures an element against the box around the row. */
  const measure = (element: Element): CountBox => {
    const { left, width, top, height } = element.getBoundingClientRect();
    return {
      left: (left - base.left) / scale,
      width: width / scale,
      top: (top - rowTop) / scale,
      height: height / scale,
    };
  };

  const counts = new Map<string, SeenCount>();
  for (const element of row.querySelectorAll<HTMLElement>(COUNT))
    counts.set(element.dataset.reactionCount!, { element, box: measure(element) });
  const plate = row.querySelector(`${COUNT}[aria-pressed=true] [data-reaction-plate]`);
  const id = plate?.closest<HTMLElement>(COUNT)?.dataset.reactionCount;
  return {
    row,
    parent,
    pill: measure(findPill(row) ?? row),
    counts,
    plate: plate && id !== undefined ? { id, box: measure(plate) } : undefined,
  };
}

/** Finds the shape around all reactions, which a row may do without. */
export const findPill = (row: HTMLElement): Element | null => row.querySelector("[data-reaction-pill]");

/** Finds the mark in one reaction of the row, seen only in the one that is yours. */
export const findPlate = ({ counts }: RowPicture, id: string | undefined): Element | null =>
  counts.get(id ?? "")?.element.querySelector("[data-reaction-plate]") ?? null;
