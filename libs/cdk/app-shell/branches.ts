import { isLaidOut, partsOf } from "./parts.ts";
import { share } from "./places.ts";
import type { Stage } from "./stage.ts";
import type { FilmValue } from "./track.ts";

/** Pages below a row that come out from under it. */
interface Branch {
  /** The element with the pages; it cuts what is not out yet. */
  element: HTMLElement;
  /** How far it is open, from 0 to 1. */
  open: FilmValue;
  /** Its full height while it moves. */
  height: number;
  /** Whether its item had a place in the layout when the last way began. */
  wasThere: boolean;
}

/** How far the pages stand higher when they begin to show, in pixels. */
const RISE = 8;
/** The spring of a branch, used by the caller for the rows below as well. */
export const BRANCH_SPRING = { stiffness: 380, damping: 38 } as const;

/**
 * Opens and closes branches of a menu. The stylesheet alone says when a branch is out (a closed one takes no place); while one moves it
 * carries `data-moving`, which has to give it a place again, and stands over the room that is kept for it.
 */
export function addBranches(root: HTMLElement, stage: Stage): void {
  const branches = new Map<HTMLElement, Branch>();
  /** Tells whether a branch is out below its row; one that stands in the flyout is not. */
  const isUnfolded = (element: HTMLElement): boolean =>
    !element.hasAttribute("data-flyout") && isLaidOut(element);
  let count = 0;

  /** Finds new branches and forgets those that left the page. */
  function sync(): void {
    const present = new Set(partsOf(root, "branch"));
    for (const element of branches.keys()) if (!present.has(element)) branches.delete(element);
    for (const element of present) {
      if (branches.has(element)) continue;
      const open = stage.film.value(`branch-${++count}`, isUnfolded(element) ? 1 : 0, BRANCH_SPRING);
      branches.set(element, { element, open, height: 0, wasThere: isLaidOut(element.parentElement!) });
    }
  }

  /** Notes where a branch goes. One whose item comes into the page only now has always been the way it is, so it gets no way. */
  function aim(branch: Branch): void {
    const { element, open, wasThere } = branch;
    open.goal = isUnfolded(element) ? 1 : 0;
    branch.wasThere = isLaidOut(element.parentElement!);
    if (wasThere || !branch.wasThere) return;
    open.place = open.goal;
    open.speed = 0;
  }

  /** Tells whether a branch has to slide in or out where somebody can see it. */
  const hasWayToGo = ({ element, open }: Branch): boolean =>
    open.place !== open.goal && !element.hasAttribute("data-flyout") && isLaidOut(element.parentElement!);

  /** Gives a branch back to the stylesheet. */
  function release({ element }: Branch): void {
    if (!element.hasAttribute("data-moving")) return;
    element.removeAttribute("data-moving");
    element.style.position = element.style.insetInline = element.style.top = "";
    for (const list of element.children) (list as HTMLElement).style.translate = "";
    element.parentElement!.style.paddingBottom = "";
  }

  /** Takes a branch out of the flow, so that it can be cut while the rows below already have their new place. */
  function take(branch: Branch): void {
    const { element, open } = branch;
    const parent = element.parentElement!;
    element.setAttribute("data-moving", open.goal ? "in" : "out");
    const top = element.offsetTop;
    branch.height = element.offsetHeight;
    element.style.position = "absolute";
    element.style.insetInline = "0";
    if (open.goal) {
      element.style.top = `${top}px`;
      parent.style.paddingBottom = `${branch.height}px`;
      return;
    }
    // The film counts from the end, and there the window is above the row line while its pages have not moved.
    element.style.top = `${top - branch.height}px`;
    for (const list of element.children) (list as HTMLElement).style.translate = `0 ${branch.height}px`;
  }

  stage.add({
    /** Asks the stylesheet which branches are out, then takes those that have a way to go; inner ones first. */
    prepare() {
      sync();
      for (const branch of branches.values()) release(branch);
      branches.forEach(aim);
      for (const branch of [...branches.values()].reverse()) if (hasWayToGo(branch)) take(branch);
    },
    /** Slides the pages out from under their row and lets them get clear. */
    draw(put) {
      for (const { element, open, height } of branches.values()) {
        if (!element.hasAttribute("data-moving")) continue;
        const hidden = (1 - open.place) * height;
        put(element, { y: -hidden });
        for (const list of element.children)
          put(list as HTMLElement, { y: hidden, opacity: share(open.place * 2 - 1) });
      }
    },
    /** Leaves all of them to the stylesheet. */
    rest: () => branches.forEach(release),
  });
}
