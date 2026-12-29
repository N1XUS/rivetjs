import { branchesCurve, curvePath } from "@rivetjs/cdk/branches";
import type { BranchesCommit, BranchesEdge, BranchesView } from "@rivetjs/cdk/branches";

/** How a line or a dot is seen: `undefined` leaves it to the stylesheet. */
type Visibility = "hidden" | undefined;

/** What is written for one line between two commits. */
export interface FirstLine {
  /** The way of the line, for `d`. */
  path: string;
  /** Colour of the branch it is drawn for. */
  color: string;
  /** Hidden while one of its ends is put away. */
  visibility: Visibility;
}

/** What is written for one dot, or for the ring around the current one. */
export interface FirstDot {
  /** Middle of the dot from the left, for `cx`. */
  x: string;
  /** Middle of the dot from the bottom, which is negative, for `cy`. */
  y: string;
  /** Colour of the branch it stands on. */
  color: string;
  /** Hidden while its commit is put away. */
  visibility: Visibility;
}

/** What is written for the dot of one commit. */
export interface FirstCommitDot extends FirstDot {
  /** How large the dot is, for `r`. */
  radius: string;
  /** Whether the dot is a circle: a merge, or a commit with a state. */
  isHollow: boolean;
  /** Whether it is the merge that waits for an answer. */
  isStopped: boolean;
}

/** Works out one line, which ends in the dots of its two commits. */
export const firstLine = (view: BranchesView, edge: BranchesEdge): FirstLine => {
  const { child, parent, color, isMerge } = edge;
  const above = view.places.get(child)!;
  const below = view.places.get(parent)!;
  const curve = branchesCurve([below.x, below.y - view.height], [above.x, above.y - view.height], isMerge);
  return {
    path: curvePath(curve),
    color,
    visibility: hiddenIf(above.isHidden || (isMerge && below.isHidden)),
  };
};

/** Works out the dot of one commit. */
export const firstDot = (view: BranchesView, commit: BranchesCommit): FirstCommitDot => {
  const { id, branch, parents, state } = commit;
  const { x, y, isHidden } = view.places.get(id)!;
  return {
    x: x.toFixed(2),
    y: (y - view.height).toFixed(2),
    radius: isHidden ? "0.00" : "5.00",
    color: view.lines.get(branch)!.color,
    visibility: hiddenIf(isHidden),
    isHollow: !!state || parents.length > 1,
    isStopped: state === "stopped",
  };
};

/** The ring around the last commit of the current branch, hidden when there is none. */
export const firstRing = (view: BranchesView): FirstDot => {
  const line = view.lines.get(view.current);
  const place = view.places.get(line?.tip ?? "");
  return {
    x: (place?.x ?? 0).toFixed(2),
    y: ((place?.y ?? 0) - view.height).toFixed(2),
    color: line?.color ?? "",
    visibility: hiddenIf(!place),
  };
};

/** Turns a yes or no into what the attribute takes. */
const hiddenIf = (isHidden: boolean): Visibility => (isHidden ? "hidden" : undefined);
