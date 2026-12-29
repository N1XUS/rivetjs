import { swapText } from "../text-transition/index.tsx";
import type { Change } from "./change.ts";
import { dropRowCopy } from "./leaving.ts";
import { spring, valueAt } from "./motion.ts";
import type { Move } from "./motion.ts";
import { dropLine } from "./moving-lines.ts";
import { SVG } from "./scene.ts";
import type { MovingCommit, Scene } from "./scene.ts";
import type { BranchesPlace } from "./types.ts";

/** How a dot grows to its size: a little over it and back. */
const DOT_GROW = spring(22, 0.62);
/** How a dot shrinks into the merge it is put away into. */
const DOT_FOLD = spring(26);
/** How the dot of a commit that was taken out shrinks. */
const DOT_LEAVE = spring(20);
/** How the words of a row fade that is put away. */
const WORDS_FOLD = spring(40);
/** How the words and the actions of a commit fade that was taken out. */
const WORDS_LEAVE = spring(44);
/** How the actions of an opened row come down. */
const ACTIONS_OPEN = spring(28);
/** How the actions go back, faster than they came. */
const ACTIONS_CLOSE = spring(44);

/** Lets every commit go to its place in the next picture. Those far from the screen are put there. */
export function moveCommits(change: Change): void {
  const { commits, isFirst, view } = change.scene;
  if (!isFirst) markCrossings(change);
  let index = 0;
  for (const [id, place] of view.places) {
    const known = commits.get(id);
    const commit = known ?? createCommit(change.scene, id, index);
    if (view.commits.has(id)) index++;
    moveCommit(change, commit, place, !known);
  }
  for (const commit of commits.values())
    if (!view.places.has(commit.id) && !commit.isGone) takeBack(change, commit);
}

/** A row that is seen and goes to another place. */
interface Passing {
  /** The commit that is written in it. */
  commit: MovingCommit;
  /** Where its words are now, in units. */
  from: number;
  /** Where its words will stand, in units. */
  to: number;
}

/** Of two rows that pass each other, marks the one with the longer way: it gets paler. */
function markCrossings(change: Change): void {
  const passing = findPassing(change);
  for (const one of passing)
    for (const other of passing) {
      if (one.from >= other.from || one.to <= other.to) continue;
      const isOneFarther = Math.abs(one.to - one.from) > Math.abs(other.to - other.from);
      (isOneFarther ? one : other).commit.isCrossing = true;
    }
}

/** Finds the rows that are seen before and after the change. */
function findPassing({ isNear, scene }: Change): Passing[] {
  const passing: Passing[] = [];
  for (const commit of scene.commits.values()) {
    const place = scene.view.places.get(commit.id);
    if (!place || place.isHidden || commit.isHidden || commit.shown.at <= 0.5) continue;
    if (isNear(commit.words.at) || isNear(place.y))
      passing.push({ commit, from: commit.words.at, to: place.y });
  }
  return passing;
}

/** Creates a commit: at rest in the first picture, later in the commit it stands on. */
function createCommit(scene: Scene, id: string, index: number): MovingCommit {
  const { commits, isFirst, parts, view } = scene;
  const place = view.places.get(id)!;
  const data = view.commits.get(id);
  const parent = isFirst ? undefined : commits.get(data?.parents[0] ?? "");
  const seen = isFirst && !place.isHidden ? 1 : 0;
  const drawnDot = isFirst ? (parts.dots.children[index] as SVGCircleElement | undefined) : undefined;
  const commit: MovingCommit = {
    id,
    x: valueAt(parent?.x.at ?? place.x),
    y: valueAt(parent?.y.at ?? place.y),
    words: valueAt(place.y),
    size: valueAt(seen, 0.004),
    shown: valueAt(seen, 0.01),
    actions: valueAt(isFirst && view.rows.get(id)?.isOpen ? 1 : 0, 0.01),
    branch: "",
    isHidden: place.isHidden,
    isCrossing: false,
    isGone: false,
    dot: data && (drawnDot ?? createDot(parts.dots)),
    row: undefined,
    rest: place.y,
    isCopy: false,
    drawnPlace: "",
    drawnRadius: "",
  };
  commits.set(id, commit);
  return commit;
}

/** Adds a dot to the drawing, over the others. */
function createDot(layer: SVGGElement): SVGCircleElement {
  const dot = layer.ownerDocument.createElementNS(SVG, "circle");
  dot.setAttribute("data-branches-dot", "");
  layer.append(dot);
  return dot;
}

/** Lets one commit go to its place, with its row, its actions and its new title. */
function moveCommit(change: Change, commit: MovingCommit, place: BranchesPlace, isNew: boolean): void {
  const { isNear, leaving, scene } = change;
  const { motion } = scene;
  const isSeen = !scene.isFirst && (isNear(place.y) || isNear(commit.y.at) || isNear(commit.words.at));
  const move: Move = isSeen ? motion.go : motion.set;
  commit.isGone = false;
  commit.isHidden = place.isHidden;
  takeRow(change, commit, place);
  move(commit.x, place.x);
  move(commit.y, place.y);
  // Words that nobody sees yet do not travel.
  if (!place.isHidden && commit.shown.at < 0.05) motion.set(commit.words, place.y);
  else move(commit.words, place.y);
  moveSight(scene, commit, move, isNew);
  dressDot(scene, commit);
  if (!isSeen) return;
  scene.near.add(commit);
  swapTitle(commit, leaving.oldTitle(commit.id));
}

/** Gives a commit the row that the page has drawn for it, or the copy of the one it had. */
function takeRow({ last, leaving, rows }: Change, commit: MovingCommit, place: BranchesPlace): void {
  const row = rows.get(commit.id);
  if (!row) {
    if (!commit.isCopy) leaving.leaveRow(commit, last);
    return;
  }
  dropRowCopy(commit);
  commit.row = row;
  commit.rest = place.y;
}

/** Lets the dot, the words and the actions of a commit appear or go. */
function moveSight({ view }: Scene, commit: MovingCommit, move: Move, isNew: boolean): void {
  const wasShown = commit.shown.to > 0.5;
  const isOpen = view.rows.get(commit.id)?.isOpen;
  if (commit.isHidden) {
    move(commit.size, 0, { pull: DOT_FOLD });
    move(commit.shown, 0, { pull: WORDS_FOLD, onRest: () => dropRowCopy(commit) });
  } else {
    // The dot of a merge waits for the line that runs into it.
    const wait = isMergeCommit(view, commit.id) ? 190 : 40;
    move(commit.size, 1, { pull: DOT_GROW, wait: isNew ? wait : 0 });
    move(commit.shown, 1, { wait: wasShown ? 0 : 130 });
  }
  if (isOpen) move(commit.actions, 1, { pull: ACTIONS_OPEN, wait: 80 });
  else move(commit.actions, 0, { pull: ACTIONS_CLOSE });
}

/** Tells whether something was merged into a commit. */
const isMergeCommit = (view: Scene["view"], id: string): boolean =>
  (view.commits.get(id)?.parents.length ?? 0) > 1;

/** Writes the colour and the kind of a dot. */
function dressDot({ view }: Scene, commit: MovingCommit): void {
  const data = view.commits.get(commit.id);
  const { dot } = commit;
  if (!data || !dot) return;
  commit.branch = data.branch;
  dot.style.setProperty("--branches-color", view.lines.get(data.branch)!.color);
  dot.toggleAttribute("data-hollow", !!data.state || isMergeCommit(view, commit.id));
  dot.toggleAttribute("data-stopped", data.state === "stopped");
}

/** Lets the letters of a title change. The page has written the new one: the old one is put back for the start. */
function swapTitle({ row }: MovingCommit, old: string | undefined): void {
  if (old === undefined) return;
  const title = row?.querySelector<HTMLElement>("[data-branches-title]");
  const text = title?.firstChild;
  if (!title || text?.nodeType !== Node.TEXT_NODE) return;
  const now = (text as Text).data;
  if (now === old) return;
  (text as Text).data = old;
  swapText(title, now, { animation: "status", hasOwnWidth: true });
}

/** Lets a commit that the app has taken out go into the commit it stood on. */
function takeBack(change: Change, commit: MovingCommit): void {
  const { isNear, last, leaving, scene } = change;
  const { motion, view } = scene;
  const parent = last.commits.get(commit.id)?.parents[0];
  const goal = parent === undefined ? undefined : view.places.get(parent);
  const isSeen = isNear(commit.y.at);
  commit.isGone = true;
  if (!commit.isCopy) leaving.leaveRow(commit, last);
  if (isSeen) scene.near.add(commit);
  /** Puts a value at its goal, and does what would follow. */
  const jump: Move = (value, to, travel) => {
    motion.set(value, to);
    travel?.onRest?.();
  };
  const move = isSeen ? motion.go : jump;
  if (goal) {
    move(commit.x, goal.x, { wait: 60 });
    move(commit.y, goal.y, { wait: 60 });
  }
  move(commit.shown, 0, { pull: WORDS_LEAVE, onRest: () => dropRowCopy(commit) });
  move(commit.actions, 0, { pull: WORDS_LEAVE });
  move(commit.size, 0, {
    pull: DOT_LEAVE,
    wait: 40,
    onRest: () => commit.isGone && dropCommit(scene, commit),
  });
}

/** Removes a commit from the page, with the lines to those it stood on. */
function dropCommit(scene: Scene, commit: MovingCommit): void {
  dropRowCopy(commit);
  commit.dot?.remove();
  scene.commits.delete(commit.id);
  scene.near.delete(commit);
  for (const line of scene.lines.values()) if (line.child === commit.id) dropLine(scene, line);
}
