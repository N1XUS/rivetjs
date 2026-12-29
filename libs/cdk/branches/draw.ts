import { clamp } from "../gestures/index.tsx";
import { branchesCurve, curvePath } from "./curve.ts";
import type { Curve } from "./curve.ts";
import { mix } from "./motion.ts";
import type { Value } from "./motion.ts";
import { writeStyle } from "./scene.ts";
import type { MovingCommit, MovingLine, MovingName, Scene } from "./scene.ts";

/** Radius of a dot, in units. */
const DOT = 5;
/** Width of the line around a dot, in units. */
const DOT_STROKE = 4;
/** From how far below the words of a new row come, in pixels. */
const WORDS_RISE = 7;
/** From how far above the actions of a row come, in pixels. */
const ACTIONS_DROP = 6;
/** Size of a name that has only begun to show, in parts of its full size. */
const NAME_SMALL = 0.7;
/** A name is fully seen a little before it has its full size. */
const NAME_FADE = 1.4;

/** Draws the dot of a commit when it has changed. Returns whether it stands somewhere else. */
export function drawDot(scene: Scene, commit: MovingCommit): boolean {
  const { dot, size, x, y } = commit;
  if (!dot) return false;
  const radius = Math.max(0, size.at) * DOT;
  const [cx, cy, r] = [x.at.toFixed(2), (y.at - scene.view.height).toFixed(2), radius.toFixed(2)];
  const place = `${cx} ${cy}`;
  const hasMoved = place !== commit.drawnPlace;
  if (!hasMoved && r === commit.drawnRadius) return false;
  commit.drawnPlace = place;
  commit.drawnRadius = r;
  dot.setAttribute("cx", cx);
  dot.setAttribute("cy", cy);
  dot.setAttribute("r", r);
  dot.style.strokeWidth = size.at > 0.5 ? "" : String(Math.max(0, DOT_STROKE * size.at));
  dot.style.visibility = radius < 0.05 ? "hidden" : "";
  return hasMoved;
}

/** Draws everything in a row but its names, which move by themselves. */
export function drawWords(scene: Scene, commit: MovingCommit): void {
  const { actions, row, words } = commit;
  if (!row) return;
  const { indent, side, unit } = scene;
  const share = clamp(commit.shown.at, 0, 1);
  const seen = share * (1 - paleness(commit));
  const x = side * (indent.at - indent.to) * unit;
  const y = (words.at - commit.rest) * unit + (1 - share) * WORDS_RISE;
  const isAtRest = Math.abs(x) < 0.05 && Math.abs(y) < 0.05;
  const place = isAtRest ? "" : moveBy(x, y);
  for (const part of row.children as Iterable<HTMLElement>) {
    if (part.hasAttribute("data-branches-names")) continue;
    const open = part.hasAttribute("data-branches-actions") ? clamp(actions.at, 0, 1) : 1;
    const opacity = seen * open;
    writeStyle(part, "transform", open < 1 ? moveBy(x, y - (1 - open) * ACTIONS_DROP) : place);
    writeStyle(part, "opacity", opacity > 0.999 ? "" : opacity.toFixed(3));
    writeStyle(part, "visibility", opacity < 0.01 ? "hidden" : "");
  }
}

/** How pale the words are, 0 to 1: rows that pass each other can be read only when they are slow. */
function paleness(commit: MovingCommit): number {
  const left = Math.abs(commit.words.at - commit.words.to);
  const pale = commit.isCrossing ? clamp((left - 3) / 9, 0, 1) : 0;
  if (left < 1) commit.isCrossing = false;
  return pale;
}

/** Finds the way of a line as it is seen now, or nothing when one of its commits is gone. */
export function curveOf({ commits, view }: Scene, line: MovingLine): Curve | undefined {
  const child = commits.get(line.child);
  const parent = commits.get(line.parent);
  if (!child || !parent) return undefined;
  const old = commits.get(line.old) ?? parent;
  const share = line.foot.at;
  return branchesCurve(
    [mix(old.x.at, parent.x.at, share), mix(old.y.at, parent.y.at, share) - view.height],
    [child.x.at, child.y.at - view.height],
    line.isMerge,
  );
}

/** Draws a line as far as it has come. */
export function drawLine(scene: Scene, line: MovingLine): void {
  const { path } = line;
  const curve = curveOf(scene, line);
  if (!curve) return;
  path.setAttribute("d", curvePath(curve));
  const share = clamp(line.drawn.at, 0, 1);
  if (share < 1) path.setAttribute("pathLength", "1");
  path.style.strokeDasharray = share > 0.999 ? "" : `${share.toFixed(4)} 2`;
  path.style.visibility = share < 0.005 || isPutAway(scene, line) ? "hidden" : "";
}

/** Tells whether a folded line has arrived: from then on it lies on the line of the other branch. */
function isPutAway({ commits }: Scene, line: MovingLine): boolean {
  const child = commits.get(line.child)!;
  const parent = commits.get(line.parent)!;
  if (child.isHidden) return hasArrived(child.x);
  return line.isMerge && parent.isHidden && hasArrived(parent.x);
}

/** Tells whether something is so near to its goal that nobody sees the rest. */
const hasArrived = ({ at, to }: Value): boolean => Math.abs(at - to) < 0.7;

/** Draws a name or a fold button where it is seen, which can be away from its row. */
export function drawName({ unit }: Scene, name: MovingName): void {
  const { dragX, dragY, element, rest, size } = name;
  const x = name.x.at + dragX.at;
  const y = (name.y.at - rest) * unit + dragY.at;
  const share = Math.max(0, size.at);
  const isAtRest = Math.abs(x) < 0.05 && Math.abs(y) < 0.05 && Math.abs(share - 1) < 0.001;
  const opacity = share * NAME_FADE;
  writeStyle(
    element,
    "transform",
    isAtRest ? "" : `${moveBy(x, y)} scale(${mix(NAME_SMALL, 1, share).toFixed(4)})`,
  );
  writeStyle(element, "opacity", opacity >= 1 ? "" : opacity.toFixed(3));
}

/** Writes a move in pixels as CSS. */
const moveBy = (x: number, y: number): string => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
