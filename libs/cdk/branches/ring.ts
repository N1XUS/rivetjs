import { clamp } from "../gestures/index.tsx";
import { curvePoints, pointOnWay } from "./curve.ts";
import type { Point } from "./curve.ts";
import { curveOf } from "./draw.ts";
import { branchesWay } from "./history.ts";
import type { Step } from "./history.ts";
import { mix, spring, valueAt } from "./motion.ts";
import type { MovingLine, Scene } from "./scene.ts";
import type { BranchesView } from "./types.ts";

/** The ring around the last commit of the current branch. */
export interface Ring {
  /** Id of the commit it stands at, or goes to. */
  readonly tip: string | undefined;
  /** Draws it where it is now. */
  draw: () => void;
  /** Sends it along the lines to the current branch, after the picture has changed. */
  turn: (last: BranchesView) => void;
}

/** A way of this many lines is as slow as it gets. */
const LONG_WAY = 5;

/** Creates the ring at the current branch of the first picture. */
export function createRing(scene: Scene): Ring {
  const { commits, lines, motion, parts } = scene;
  /** How far it has come on its way, 0 to 1. */
  const along = valueAt(1, 0.002);
  /** From the start of the way to where it was when it left. */
  const lagX = valueAt(0);
  const lagY = valueAt(0);
  let tip = tipOf(scene.view);
  let way: Step<MovingLine>[] = [];
  /** Where it was drawn last, in units. */
  let seenAt: Point = [0, 0];

  /** The place on its way, or nothing when it stands at its commit. */
  function placeOnWay(): Point | undefined {
    if (!way.length || along.at === 1) return undefined;
    const points = way.flatMap(([line, isBack]) => {
      const curve = lines.get(line.key) === line ? curveOf(scene, line) : undefined;
      if (!curve) return [];
      return isBack ? curvePoints(curve).reverse() : curvePoints(curve);
    });
    return points.length > 1 ? pointOnWay(points, clamp(along.at, 0, 1)) : undefined;
  }

  const ring: Ring = {
    get tip() {
      return tip;
    },
    draw() {
      const commit = tip === undefined ? undefined : commits.get(tip);
      parts.ring.style.visibility = commit ? "" : "hidden";
      if (!commit) return;
      const { height } = scene.view;
      const [x, y] = placeOnWay() ?? [commit.x.at, commit.y.at - height];
      seenAt = [x + lagX.at, y + height + lagY.at];
      parts.ring.setAttribute("cx", seenAt[0].toFixed(2));
      parts.ring.setAttribute("cy", (seenAt[1] - height).toFixed(2));
    },
    turn(last) {
      const { view } = scene;
      const old = tip;
      parts.ring.style.setProperty("--branches-color", view.lines.get(view.current)?.color ?? "");
      tip = tipOf(view);
      if (tip === old) return;
      const from = old === undefined ? undefined : commits.get(old);
      way = from && tip !== undefined && scene.near.size ? branchesWay(lines.values(), from.id, tip) : [];
      const isMoving = !!from && way.length > 0;
      motion.set(along, isMoving ? 0 : 1);
      motion.set(lagX, isMoving ? seenAt[0] - from.x.at : 0);
      motion.set(lagY, isMoving ? seenAt[1] - from.y.at : 0);
      if (!isMoving) return;
      motion.go(lagX, 0);
      motion.go(lagY, 0);
      // Farther takes longer, but not much.
      const speed = mix(19, 11, Math.min(LONG_WAY, way.length) / LONG_WAY);
      motion.go(along, 1, { pull: spring(speed), wait: isNewMerge(view, last, tip!) ? 90 : 0 });
    },
  };
  return ring;
}

/** The last commit of the branch somebody is on, by id. */
const tipOf = (view: BranchesView): string | undefined => view.lines.get(view.current)?.tip;

/** Tells whether a commit is a merge that the last picture did not have. */
const isNewMerge = (view: BranchesView, last: BranchesView, id: string): boolean =>
  !last.commits.has(id) && view.commits.get(id)!.parents.length > 1;
