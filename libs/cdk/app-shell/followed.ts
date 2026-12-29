import type { Side } from "./follow.ts";
import { barPartsOf, partSelector, partsOf } from "./parts.ts";
import type { Stage } from "./stage.ts";

/**
 * Everything that may travel: what is marked, and each part of the bar, so that an app marks nothing there. Free room has nothing to show,
 * and links that lie in it are placed by it: a moved one would take them along.
 */
const TRAVELLERS = `${partSelector("follow")}, ${partSelector("strip")} > :not(${partSelector("menu")}, ${partSelector("room")})`;

/** Finds the parts of the bar that go with the page beside the menu. A list of links does not: each of its links travels alone. */
const barTravellersOf = (root: HTMLElement): HTMLElement[] =>
  barPartsOf(root).filter((part) => part.matches(TRAVELLERS));

/** Reads which sides of an element are followed; a part of the bar that says nothing only goes sideways. */
const sidesOf = (element: HTMLElement): Side[] =>
  (element.getAttribute("data-shell-follow") ?? "x").split(" ") as Side[];

/**
 * Follows everything in the page that carries `data-shell-follow`, for example `"x"` or `"x width"`, and all that stands in the bar. The
 * page decides what travels; the stylesheet decides where to. `data-shell-cut` tells how many pixels it clips away at either end of a piece.
 */
export function addFollowed(root: HTMLElement, stage: Stage): void {
  const known = new Set<HTMLElement>();
  stage.add({
    /** Finds new elements and forgets those that left the page. */
    prepare() {
      const present = new Set([...partsOf(root, "follow"), ...barTravellersOf(root)]);
      for (const element of known) {
        if (present.has(element)) continue;
        stage.followers.remove(element);
        known.delete(element);
      }
      for (const element of present) {
        if (known.has(element)) continue;
        known.add(element);
        stage.followers.add(element, {
          sides: sidesOf(element),
          cut: Number(element.getAttribute("data-shell-cut")),
          inside: element.parentElement?.closest<HTMLElement>(TRAVELLERS),
        });
      }
    },
  });
}
