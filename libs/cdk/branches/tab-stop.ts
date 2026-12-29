import type { Scene } from "./scene.ts";

/** One commit is a stop of the Tab key; the arrows go to the others. */
export interface TabStop {
  /** Makes a commit the stop, by id. */
  set: (id: string | undefined) => void;
  /** Keeps the stop after the picture has changed, or takes the first row when it is gone. */
  keep: () => void;
}

/** Creates the stop of one list, at no commit yet. */
export function createTabStop(scene: Scene): TabStop {
  const { list } = scene.parts;
  let stop: string | undefined;

  /** Writes whether the Tab key stops at a commit. */
  const write = (id: string | undefined, tabindex: "0" | "-1"): void =>
    pressOf(scene.commits.get(id ?? "")?.row)?.setAttribute("tabindex", tabindex);

  /** Makes a commit the stop in place of the last one. */
  function set(id: string | undefined): void {
    if (stop !== id) write(stop, "-1");
    stop = id;
    write(id, "0");
  }

  const tabStop: TabStop = {
    set,
    keep() {
      const first = commitOf(list.firstElementChild);
      const isThere = stop !== undefined && scene.view.rows.has(stop);
      // The page draws the first row as the stop.
      if (isThere && stop !== first) pressOf(list.firstElementChild)?.setAttribute("tabindex", "-1");
      set(isThere ? stop : first);
    },
  };
  return tabStop;
}

/** The button of a row, which takes the focus. */
export const pressOf = (row: Element | null | undefined): HTMLElement | null =>
  row?.querySelector<HTMLElement>("[data-branches-press]") ?? null;

/** Id of the commit in whose row an element stands. */
export const commitOf = (element: Element | null | undefined): string | undefined =>
  element?.closest("[data-branches-row]")?.getAttribute("data-branches-row") ?? undefined;
