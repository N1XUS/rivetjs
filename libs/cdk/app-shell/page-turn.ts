import { partOf, partSelector } from "./parts.ts";
import { isStill } from "./still.ts";

/** Which way a new page comes from: up for a row below the last one, down for a row above it, no way at all. */
export type Turn = 1 | -1 | 0;

/** How far away new content begins, in pixels. */
const WAY = 10;
/** How long new content takes to arrive, in ms. */
const ARRIVE = 240;
/** Fast at first, calm at the end, as everything that answers to a press. */
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Tells whether a record brought new elements into the page. */
const isNewContent = (record: MutationRecord, page: Element): boolean =>
  record.type === "childList" &&
  page.contains(record.target) &&
  [...record.addedNodes].some((node) => node instanceof Element);

/** Finds the row that is open now, or the one that no longer is, among the changes. */
function rowIn(records: readonly MutationRecord[], isCurrent: boolean): Element | undefined {
  return records
    .filter((record) => record.attributeName === "aria-current")
    .map((record) => record.target as Element)
    .find((row) => row.matches(partSelector("row")) && row.hasAttribute("aria-current") === isCurrent);
}

/** Tells which way a page lies from the last one, by the order of their rows in the menu. */
function wayTo(now: Element, before: Element | undefined): Turn {
  const isBelow = !before || before.compareDocumentPosition(now) & Node.DOCUMENT_POSITION_FOLLOWING;
  return isBelow ? 1 : -1;
}

/** Tells what a page is called: its first heading, which no list of headings changes while somebody reads. */
const titleOf = (page: Element | null): string => page?.querySelector("h1, h2")?.textContent ?? "";

/** Finds out from changes in the document that another page is open. */
export interface PageWatch {
  /** Reads changes in the order they come, and tells which way the page turned with them. */
  read: (records: readonly MutationRecord[]) => Turn;
}

/**
 * Watches for another page. Its row and its content mostly change together; a router may bring the content later, then another title says
 * that it is there. A row alone turns nothing: a list of headings marks the one that is being read.
 */
export function createPageWatch(root: HTMLElement): PageWatch {
  let title = titleOf(partOf(root, "page"));
  /** The way to the page whose row is marked and whose content has not come yet. */
  let awaited: Turn = 0;
  return {
    /** Looks at the page only when a row has changed, or its content is awaited. */
    read(records) {
      const now = rowIn(records, true);
      if (now) awaited = wayTo(now, rowIn(records, false));
      const page = partOf(root, "page");
      if (!awaited || !page) return 0;
      const isTold = !!now && records.some((record) => isNewContent(record, page));
      const last = title;
      title = titleOf(page);
      if (!isTold && title === last) return 0;
      const turn = awaited;
      awaited = 0;
      return turn;
    },
  };
}

/** Lets the content of a new page arrive from the side its row lies on. Rows that stay over the page, as tools do, stand still. */
export function turnPage(root: HTMLElement, turn: Turn): void {
  const page = partOf(root, "page");
  if (!turn || !page || page.dataset.shellPage === "still" || isStill(root)) return;
  for (const child of page.children) {
    if (getComputedStyle(child).position === "sticky") continue;
    child.animate(
      [
        { opacity: 0, translate: `0 ${WAY * turn}px` },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: ARRIVE, easing: EASE },
    );
  }
}
