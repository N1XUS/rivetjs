/** The new page is drawn by then, in ms. The first click of a document is drawn a task later than others. */
const DRAWN = 50;

/** Gives the focus to the current page when the pressed gap is gone, and the focus with it. */
export const keepFocusIn = (row: Element | null): void => {
  setTimeout(() => {
    if (!row?.isConnected || document.activeElement !== document.body) return;
    row.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true });
  }, DRAWN);
};
