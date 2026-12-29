import { wakeDrawing } from "../effects/loop.ts";
import { tick } from "../gestures/index.tsx";
import { nameOf, readSight } from "./scene.ts";
import type { MovingLine, Scene, Sight } from "./scene.ts";
import type { BranchesPick } from "./types.ts";

/** What somebody looks at: the other branches step back, and a merge shows its line before it is made. */
export interface Highlight {
  /** The branch that would get the commits, while it is shown. */
  readonly into: string | undefined;
  /** Whether some branches have stepped back. */
  readonly isOn: boolean;
  /** Lets all branches but these step back, or none. */
  lookAt: (branches: readonly string[] | undefined) => void;
  /** Shows the line that a merge would draw, or takes it away. */
  showMerge: (from: string, into: string | undefined) => void;
  /** Draws that line between the dots, where they are now. */
  draw: () => void;
}

/** How far the line of a coming merge rises over the higher dot, in units. */
const RISE = 30;

/** Creates the highlight of a graph, with nothing lit. */
export function createHighlight(scene: Scene): Highlight {
  const { commits, lines, parts } = scene;
  const pale = new Set<Element>();
  let pick: BranchesPick | undefined;

  /** Tells whether a line is on the screen, also one whose ends are both outside. */
  function isLineNear(line: MovingLine, isNear: Sight): boolean {
    const child = commits.get(line.child);
    const parent = commits.get(line.parent);
    if (!child || !parent) return false;
    const [top, bottom] = [child.y.at, parent.y.at];
    return isNear(top) || isNear(bottom) || (top < bottom && isNear((top + bottom) / 2));
  }

  /** Lets all branches but these step back. Only what is near the screen is touched. */
  function lookAt(branches: readonly string[] | undefined): void {
    for (const element of pale) element.removeAttribute("data-pale");
    pale.clear();
    if (!branches) return;
    /** Lets one element step back, unless its branch is looked at. */
    const dim = (element: Element | undefined, branch: string): void => {
      if (!element || branches.includes(branch)) return;
      element.setAttribute("data-pale", "");
      pale.add(element);
    };
    const isNear = readSight(scene);
    for (const commit of commits.values()) {
      if (!isNear(commit.y.at)) continue;
      dim(commit.dot, commit.branch);
      dim(commit.row, commit.branch);
    }
    for (const line of lines.values()) if (isLineNear(line, isNear)) dim(line.path, line.branch);
  }

  const highlight: Highlight = {
    get into() {
      return pick?.into;
    },
    get isOn() {
      return pale.size > 0;
    },
    lookAt,
    showMerge(from, into) {
      if (pick?.into === into) return;
      nameOf(scene, pick?.into)?.element.removeAttribute("data-drop");
      pick = into === undefined ? undefined : { from, into };
      parts.preview.toggleAttribute("data-shown", !!pick);
      if (pick) {
        nameOf(scene, into)?.element.setAttribute("data-drop", "");
        parts.preview.style.setProperty("--branches-color", scene.view.lines.get(from)!.color);
        tick(8);
      }
      lookAt(into === undefined ? [from] : [from, into]);
      wakeDrawing(parts.graph);
    },
    draw() {
      if (!pick) return;
      const from = tipOf(scene, pick.from);
      const into = tipOf(scene, pick.into);
      if (!from || !into) return;
      const { height } = scene.view;
      const [x, y] = [from.x.at, from.y.at - height];
      const [goalX, goalY] = [into.x.at, into.y.at - height];
      parts.preview.setAttribute("d", previewPath(x, y, goalX, goalY));
    },
  };
  return highlight;
}

/** The last commit of a branch, as it is on the page. */
const tipOf = ({ commits, view }: Scene, branch: string) => commits.get(view.lines.get(branch)?.tip ?? "");

/** Writes the line of a coming merge: up from both dots, to a place over the higher one. */
function previewPath(x: number, y: number, goalX: number, goalY: number): string {
  const higher = Math.min(y, goalY);
  const top = higher - RISE;
  const straight = y > higher ? `V${higher}` : "";
  const bend = `C${x} ${higher - 18} ${goalX} ${top + 14} ${goalX} ${top}`;
  return `M${x} ${y}${straight}${bend}M${goalX} ${goalY}V${top}`;
}
