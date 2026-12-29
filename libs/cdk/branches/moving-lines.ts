import { drawDot, drawLine, drawWords } from "./draw.ts";
import { spring, valueAt } from "./motion.ts";
import { SVG } from "./scene.ts";
import type { MovingLine, Scene } from "./scene.ts";
import type { BranchesEdge } from "./types.ts";

/** How a new merge is drawn, from its branch up. */
const DRAW = spring(15);
/** How an old one runs back, a little faster. */
const RUN_BACK = spring(20);

/** Lets every line follow its commits into the next picture. New merges are drawn, old ones run back. */
export function moveLines(scene: Scene): void {
  const { commits, lines, motion, view } = scene;
  const kept = new Set<string>();
  view.edges.forEach((edge, index) => {
    kept.add(edge.key);
    moveLine(scene, edge, index);
  });
  for (const line of lines.values()) {
    if (kept.has(line.key) || line.isGone) continue;
    line.isGone = true;
    // A merge runs back into its branch. The line a commit stands on goes with the commit.
    if (line.isMerge)
      motion.go(line.drawn, 0, { pull: RUN_BACK, onRest: () => line.isGone && dropLine(scene, line) });
    else if (!commits.get(line.child)?.isGone) dropLine(scene, line);
  }
}

/** Lets one line go to its place, or adds it. */
function moveLine(scene: Scene, edge: BranchesEdge, index: number): void {
  const { commits, lines, motion, near } = scene;
  const isSeen = near.has(commits.get(edge.child)!) || near.has(commits.get(edge.parent)!);
  const line = lines.get(edge.key) ?? createLine(scene, edge, index, isSeen);
  if (line.parent !== edge.parent) {
    // The foot walks from the commit it stood on to the new one.
    line.old = line.parent;
    motion.set(line.foot, 0);
    if (isSeen) motion.go(line.foot, 1);
    else motion.set(line.foot, 1);
  }
  line.isGone = false;
  if (line.drawn.to < 1 || line.drawn.at < 1) motion.go(line.drawn, 1, { pull: DRAW });
  line.parent = edge.parent;
  line.branch = edge.branch;
  if (line.color === edge.color) return;
  line.color = edge.color;
  line.path.style.setProperty("--branches-color", edge.color);
}

/** Creates a line. In the first picture the page has drawn its element already. */
function createLine(scene: Scene, edge: BranchesEdge, index: number, isSeen: boolean): MovingLine {
  const { isFirst, lines, parts, view } = scene;
  const drawnPath = isFirst ? (parts.edges.children[index] as SVGPathElement | undefined) : undefined;
  const line: MovingLine = {
    ...edge,
    path: drawnPath ?? createPath(parts.edges, edge.branch === view.main),
    old: edge.parent,
    isGone: false,
    color: "",
    drawn: valueAt(edge.isMerge && isSeen ? 0 : 1, 0.003),
    foot: valueAt(1, 0.002),
  };
  lines.set(edge.key, line);
  return line;
}

/** Adds the element of a line: those of the main branch over the others. */
function createPath(layer: SVGGElement, isMain: boolean): SVGPathElement {
  const path = layer.ownerDocument.createElementNS(SVG, "path");
  path.setAttribute("data-branches-edge", "");
  if (isMain) layer.append(path);
  else layer.prepend(path);
  return path;
}

/** Removes a line from the page at once. */
export function dropLine({ lines, motion, nearLines }: Scene, line: MovingLine): void {
  motion.stop(line.drawn, line.foot);
  line.path.remove();
  lines.delete(line.key);
  nearLines.delete(line);
}

/** Draws once what lies far away, and finds the lines that have to be drawn on every frame. */
export function drawFar(scene: Scene): void {
  const { commits, lines, motion, near } = scene;
  const moved = new Set<string>();
  for (const commit of commits.values()) {
    if (drawDot(scene, commit) || !commit.dot) moved.add(commit.id);
    if (!near.has(commit)) drawWords(scene, commit);
  }
  const nearLines = new Set<MovingLine>();
  for (const line of lines.values()) {
    const child = commits.get(line.child);
    const parent = commits.get(line.parent);
    if (!child || !parent) dropLine(scene, line);
    else if (near.has(child) || near.has(parent) || motion.isMoving(line.drawn) || motion.isMoving(line.foot))
      nearLines.add(line);
    else if (moved.has(line.child) || moved.has(line.parent)) drawLine(scene, line);
  }
  scene.nearLines = nearLines;
}
