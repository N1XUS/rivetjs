import { partOf } from "./parts.ts";
import { isStill } from "./still.ts";

/** How far below its place new content begins, in pixels. */
const WAY = 9;
/** How long each piece takes to arrive, in ms. */
const ARRIVE = 240;
/** Time between one piece and the next, in ms. */
const STEP = 40;
/** The pieces after this one arrive together with it. */
const LAST = 5;
/** Fast at first and calm at the end, like a new page. */
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Finds the heading that tells what the panel is about. */
const headingIn = (panel: Element): Element | null => panel.querySelector("h1, h2, h3, h4");

/** Reads the words of a heading. A number in it may count up while somebody reads, which makes it no other content. */
const wordsOf = (heading: Element | null): string => heading?.textContent?.replace(/\d+/g, "") ?? "";

/** Finds the pieces of the content: its children, or those of the one box that an app has put around them. */
function piecesOf(panel: Element): Element[] {
  const pieces = [...panel.children];
  return pieces.length === 1 && pieces[0]!.children.length > 1 ? piecesOf(pieces[0]!) : pieces;
}

/** Watches what the panel on the side shows. */
export interface AsideTurn {
  /** Stops watching what the panel shows. */
  destroy(): void;
}

/**
 * Lets the content of the side panel arrive piece by piece when it is about something else than before: another heading tells so. While
 * the panel comes in itself its content comes with it. Nothing is watched where the app turned it off with `data-shell-aside="still"`.
 */
export function attachAsideTurn(root: HTMLElement): AsideTurn | undefined {
  const aside = partOf(root, "aside");
  const inner = partOf(root, "aside-inner");
  if (!aside || !inner || aside.dataset.shellAside === "still") return undefined;
  let heading = headingIn(inner);
  let words = wordsOf(heading);

  /** Tells whether the panel is about something else now, and remembers what. */
  function hasTurned(): boolean {
    const [lastHeading, lastWords] = [heading, words];
    heading = headingIn(inner!);
    words = wordsOf(heading);
    return !!lastHeading && !!heading && (heading !== lastHeading || words !== lastWords);
  }

  /** Lets the pieces come up one after another. */
  function arrive(): void {
    piecesOf(inner!).forEach((piece, i) =>
      piece.animate(
        [
          { opacity: 0, translate: `0 ${WAY}px` },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: ARRIVE, delay: Math.min(LAST, i) * STEP, easing: EASE, fill: "backwards" },
      ),
    );
  }

  /** Tells whether the panel stands open and still. */
  const isAtRest = (): boolean =>
    !aside.hasAttribute("data-moving") && getComputedStyle(aside).visibility !== "hidden";

  const observer = new MutationObserver(() => {
    if (hasTurned() && isAtRest() && !isStill(root)) arrive();
  });
  observer.observe(inner, { subtree: true, childList: true, characterData: true });
  return {
    /** Stops watching the panel, which stays as it is. */
    destroy: () => observer.disconnect(),
  };
}
