/** What counts as a row of the list. */
const ROW = "li, [role=listitem], [role=row], article";

/** Watches for rows that come in on top of the list. */
export interface Arrivals {
  /** Remembers the first row and where it is, and begins to watch. */
  watch: () => void;
  /** Stops watching, until the next time something loads. */
  stop: () => void;
}

/** Tells by how many pixels the first row was pushed down, right when it happens and before it is seen. */
export function createArrivals(content: HTMLElement, onAdded: (height: number) => void): Arrivals {
  /** The row that was the first one, what it says, and where it is in the list. */
  let row: Element | null | undefined;
  let text: string | null = null;
  let top = 0;

  /** How far a row is below the top of the content, wherever that has moved. */
  const placeOf = (element: Element): number =>
    element.getBoundingClientRect().top - content.getBoundingClientRect().top;
  const changes = new MutationObserver(() => {
    // The first change of a list that came from the server may build its rows again: the same row says the same.
    if (row && !row.isConnected)
      row = [...content.querySelectorAll(ROW)].find((other) => other.textContent === text);
    if (!row) return;
    const now = placeOf(row);
    const added = Math.min(now - top, content.ownerDocument.documentElement.clientHeight);
    top = now;
    if (added >= 1) onAdded(added);
  });

  const arrivals: Arrivals = {
    watch: () => {
      row = content.querySelector(ROW) ?? content.firstElementChild;
      text = row && row.textContent;
      top = row ? placeOf(row) : 0;
      changes.observe(content, { childList: true, subtree: true });
    },
    stop: () => changes.disconnect(),
  };
  return arrivals;
}
