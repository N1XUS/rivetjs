import type { Leaving } from "./leaving.ts";
import { moveCommits } from "./moving-commits.ts";
import { drawFar, moveLines } from "./moving-lines.ts";
import { moveNames } from "./moving-names.ts";
import type { Ring } from "./ring.ts";
import { measure, readSight } from "./scene.ts";
import type { Scene } from "./scene.ts";
import { commitOf } from "./tab-stop.ts";
import type { BranchesView } from "./types.ts";

/** Takes over a picture that the page has drawn: what is near the screen starts from where it was seen. */
export function paint(scene: Scene, view: BranchesView, leaving: Leaving, ring: Ring): void {
  const last = scene.view;
  scene.view = view;
  scene.near = new Set();
  measure(scene);
  // The lines need the commits near the screen, the names the size of a unit, the ring both.
  moveCommits({ scene, last, leaving, isNear: readSight(scene), rows: readRows(scene.parts.list) });
  moveLines(scene);
  drawFar(scene);
  scene.motion.go(scene.indent, view.indent);
  moveNames(scene, leaving);
  ring.turn(last);
  leaving.clear();
  scene.isFirst = false;
}

/** Finds the rows the page has drawn, by the id of their commit. */
function readRows(list: HTMLElement): Map<string, HTMLElement> {
  const rows = new Map<string, HTMLElement>();
  for (const row of list.children as Iterable<HTMLElement>) rows.set(commitOf(row)!, row);
  return rows;
}
