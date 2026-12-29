import { cloneWithoutIds } from "../gestures/index.tsx";
import { HALF_ROW, readSight } from "./scene.ts";
import type { MovingCommit, Scene, Sight } from "./scene.ts";
import type { BranchesView } from "./types.ts";

/** Remembers the last picture before the page changes: what leaves, and what will say something else. */
export interface Leaving {
  /** Remembers what the next picture will not have. Any number of times before the page changes. */
  before: (next: BranchesView) => void;
  /** The copy of a name or a fold button that leaves. */
  nameCopy: (key: string) => HTMLElement | undefined;
  /** The title a commit had, when it will have another one. */
  oldTitle: (id: string) => string | undefined;
  /** Puts something over the rows that takes no press. */
  add: (element: HTMLElement) => void;
  /** Gives the row of a commit to its copy, which stands where the row stood. */
  leaveRow: (commit: MovingCommit, last: BranchesView) => void;
  /** Forgets everything, once the next picture is on the page. */
  clear: () => void;
  /** Name of the branch whose name had the focus. Can be asked once. */
  takeFocus: () => string | undefined;
  /** Removes the copies from the page. */
  destroy: () => void;
}

/** Creates the memory of one graph, and the layer for its copies. */
export function createLeaving(scene: Scene): Leaving {
  const { list, root, sheet } = scene.parts;
  const layer = createLayer(sheet);
  const nameCopies = new Map<string, HTMLElement>();
  const rowCopies = new Map<string, HTMLElement>();
  const titles = new Map<string, string>();
  let isAsked = false;
  let focused: string | undefined;

  /** Notes which name has the focus, since its row may be drawn anew. */
  function rememberFocus(): void {
    const active = root.ownerDocument.activeElement;
    const branch = active?.getAttribute("data-branches-name") ?? undefined;
    focused = list.contains(active) ? branch : undefined;
  }

  /** Reads the names again: the window may have another width than when they were read. */
  function readNamePlaces(): void {
    for (const name of scene.names.values()) {
      const { element } = name;
      if (!name.isCopy && element.isConnected)
        Object.assign(name, { left: element.offsetLeft, width: element.offsetWidth });
    }
  }

  /** Copies the names that the next picture does not have. */
  function copyNames(next: BranchesView, isNear: Sight): void {
    const stay = new Set<string>();
    for (const row of next.rows.values()) {
      for (const name of row.names) stay.add(`name ${name}`);
      for (const name of row.folds) stay.add(`fold ${name}`);
    }
    for (const { element, isCopy, key, y } of scene.names.values())
      if (!isCopy && !stay.has(key) && !nameCopies.has(key) && isNear(y.at))
        nameCopies.set(key, cloneWithoutIds(element));
  }

  /** Notes the title of a row, for the letters that will change. */
  function rememberTitle(id: string, row: HTMLElement): void {
    if (titles.has(id)) return;
    const title = row.querySelector("[data-branches-title]");
    if (title) titles.set(id, title.textContent!);
  }

  /** Copies the rows that leave, and notes the titles that will change. */
  function copyRows(next: BranchesView, isNear: Sight): void {
    for (const [id, { commit }] of scene.view.rows) {
      const row = scene.commits.get(id)?.row;
      if (!row || !isNear(scene.view.places.get(id)!.y)) continue;
      const after = next.commits.get(id);
      const isChanged = !!after && (after.title !== commit.title || after.state !== commit.state);
      if (isChanged) rememberTitle(id, row);
      if (!next.rows.has(id) && !rowCopies.has(id)) rowCopies.set(id, copyRow(row));
    }
  }

  const leaving: Leaving = {
    before(next) {
      if (next === scene.view) return;
      const isNear = readSight(scene);
      if (!isAsked) {
        isAsked = true;
        rememberFocus();
        readNamePlaces();
      }
      copyNames(next, isNear);
      copyRows(next, isNear);
    },
    nameCopy: (key) => nameCopies.get(key),
    oldTitle: (id) => titles.get(id),
    add: (element) => layer.append(element),
    leaveRow(commit, last) {
      const copy = rowCopies.get(commit.id);
      commit.row = copy;
      commit.isCopy = !!copy;
      if (!copy) return;
      commit.rest = last.places.get(commit.id)?.y ?? commit.words.at;
      const top = (commit.rest - HALF_ROW) * scene.unit;
      copy.style.cssText += `;position:absolute;inset-inline:0;top:${top}px`;
      layer.append(copy);
    },
    clear() {
      nameCopies.clear();
      rowCopies.clear();
      titles.clear();
      isAsked = false;
    },
    takeFocus() {
      const branch = focused;
      focused = undefined;
      return branch;
    },
    destroy: () => layer.remove(),
  };
  return leaving;
}

/** Adds the box over the rows in which copies leave. */
function createLayer(sheet: HTMLElement): HTMLElement {
  const layer = sheet.ownerDocument.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("data-branches-leaving", "");
  layer.inert = true;
  layer.style.cssText = "position:absolute;inset:0;pointer-events:none";
  sheet.append(layer);
  return layer;
}

/** Copies a row without its names: those leave, or go on, by themselves. */
function copyRow(row: HTMLElement): HTMLElement {
  const copy = cloneWithoutIds(row);
  copy.querySelector<HTMLElement>("[data-branches-names]")?.style.setProperty("visibility", "hidden");
  return copy;
}

/** Removes the copy of a row once nobody sees it any more. */
export function dropRowCopy(commit: MovingCommit): void {
  if (!commit.isCopy) return;
  commit.row?.remove();
  commit.row = undefined;
  commit.isCopy = false;
}
