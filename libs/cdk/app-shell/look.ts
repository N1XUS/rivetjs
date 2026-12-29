import { endsIn, partOf } from "./parts.ts";
import type { Stage } from "./stage.ts";
import { isStill } from "./still.ts";
import type { FilmValueOptions } from "./track.ts";
import { isInWindow } from "./windows.ts";

/** The spring of everything that goes to its place in another look: calm, because the whole screen moves. */
export const LOOK_SPRING: FilmValueOptions = { stiffness: 280, damping: 33 };
/** How long the stylesheet may take for the colours, in ms. It takes a little less, so that it is over before the mark goes. */
const COLOURS = 360;

/** Tells when a shell gets another look, and takes the colours along. */
export interface Look {
  /** Notes the look that the page has now, and tells whether it is another one than before. */
  hasChanged(): boolean;
  /** Takes the mark off the page, when the shell leaves it. */
  destroy(): void;
}

/**
 * Leads a shell from one `data-variant` to another. Places are followed like in any other change; what no place tells, the colours, corners
 * and shadows of the grounds, is a transition in the stylesheet that runs only while the root carries `data-changing-look`. All other
 * changes keep their colours, so nothing else pays for it.
 */
export function addLook(root: HTMLElement, stage: Stage): Look {
  let look = root.getAttribute("data-variant");
  let timer = 0;
  /** What stands at the end of a row, while the start of all rows travels and the end does not. */
  let ends: HTMLElement[] = [];

  /** Takes the mark off the page once the colours have arrived. */
  function finish(): void {
    clearTimeout(timer);
    root.removeAttribute("data-changing-look");
  }

  stage.add({
    /** Lets go of the ends of the rows. */
    rest: () => void (ends = []),
    /** Keeps the ends of the rows where they are: the rows start elsewhere in a card, but end at the same line. */
    draw(put) {
      const inner = ends.length ? partOf(root, "menu-inner") : null;
      const start = inner && stage.followers.valueOf(inner, "x");
      if (start) for (const end of ends) put(end, { x: start.goal - start.place });
    },
  });

  return {
    /** Marks the page before the browser reads the new styles, so that it sees both looks. */
    hasChanged() {
      const now = root.getAttribute("data-variant");
      if (now === look) return false;
      look = now;
      finish();
      if (isStill(root)) return true;
      root.setAttribute("data-changing-look", "");
      timer = window.setTimeout(finish, COLOURS);
      ends = endsIn(root).filter((end) => !isInWindow(end));
      return true;
    },
    destroy: finish,
  };
}
