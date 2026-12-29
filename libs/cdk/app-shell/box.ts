/**
 * Makes a flat shape that can get wider without squeezing its round corners: two ends that keep their shape, and a middle that is scaled.
 * For marks that a page is written without; the cards of the shell are written by the server with the same three children.
 */
export function createBox(document: Document, kind: string): HTMLElement {
  const box = document.createElement("i");
  box.setAttribute("aria-hidden", "true");
  box.setAttribute("data-shell-box", kind);
  for (let i = 0; i < 3; i++) {
    const piece = document.createElement("i");
    piece.setAttribute("data-shell-follow", "x width");
    if (!i) piece.setAttribute("data-shell-cut", "2");
    box.append(piece);
  }
  return box;
}
