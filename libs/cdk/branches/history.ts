import type { BranchesCommit, BranchesEdge, BranchesView } from "./types.ts";

/** How far two branches are from each other, in commits. */
interface Distance {
  /** Commits that only the first branch has. */
  ahead: number;
  /** Commits that only the second branch has. */
  behind: number;
}

/** Counts the commits that `from` has and `into` does not, and the other way round. */
export function branchesDistance(view: BranchesView, from: string, into: string): Distance {
  const [a, b] = [commitsOf(view, from), commitsOf(view, into)];
  /** Counts what one side has and the other does not, without empty branches. */
  const countMissing = (list: Set<string>, other: Set<string>): number => {
    let sum = 0;
    for (const id of list) if (!other.has(id) && view.commits.get(id)!.state !== "empty") sum++;
    return sum;
  };
  return { ahead: countMissing(a, b), behind: countMissing(b, a) };
}

/** All commits that can be reached from the end of a branch, by id. */
function commitsOf(view: BranchesView, name: string): Set<string> {
  const found = new Set<string>();
  const next = [view.lines.get(name)?.tip];
  while (next.length) {
    const id = next.pop();
    if (id === undefined || found.has(id) || !view.commits.has(id)) continue;
    found.add(id);
    next.push(...view.commits.get(id)!.parents);
  }
  return found;
}

/** The merge that waits for an answer, if there is one. */
export const stoppedMerge = (view: BranchesView): BranchesCommit | undefined => {
  for (const { commit } of view.rows.values()) if (commit.state === "stopped") return commit;
  return undefined;
};

/** Tells whether `from` has something that `into` does not. */
export const canMergeBranches = (view: BranchesView, from: string, into: string): boolean =>
  from !== into &&
  !stoppedMerge(view) &&
  !!view.lines.get(into)?.tip &&
  branchesDistance(view, from, into).ahead > 0;

/** One line of a way; `isBack` runs it from the child down to its parent. */
export type Step<T> = readonly [edge: T, isBack: boolean];

/** What a line has to know about itself to be part of a way. */
type Ends = Pick<BranchesEdge, "child" | "parent">;

/** The shortest way along the lines from one commit to another, `[]` when there is none. */
export function branchesWay<T extends Ends>(edges: Iterable<T>, from: string, to: string): Step<T>[] {
  if (from === to) return [];
  const around = stepsByCommit(edges);
  /** How each commit was reached first, which is the shortest way to it. */
  const reachedBy = new Map<string, Step<T> | undefined>([[from, undefined]]);
  const next = [from];
  for (let i = 0; i < next.length && !reachedBy.has(to); i++)
    for (const step of around.get(next[i]!) ?? []) {
      const [edge, isBack] = step;
      const other = isBack ? edge.parent : edge.child;
      if (reachedBy.has(other)) continue;
      reachedBy.set(other, step);
      next.push(other);
    }
  return walkBack(reachedBy, to);
}

/** Finds the steps that leave each commit, down and up. */
function stepsByCommit<T extends Ends>(edges: Iterable<T>): Map<string, Step<T>[]> {
  const around = new Map<string, Step<T>[]>();
  for (const edge of edges) {
    addTo(around, edge.child, [edge, true]);
    addTo(around, edge.parent, [edge, false]);
  }
  return around;
}

/** Follows the steps from the goal to the start, and gives them in the order they are walked. */
function walkBack<T extends Ends>(
  reachedBy: ReadonlyMap<string, Step<T> | undefined>,
  to: string,
): Step<T>[] {
  const way: Step<T>[] = [];
  let step = reachedBy.get(to);
  while (step) {
    way.unshift(step);
    const [edge, isBack] = step;
    step = reachedBy.get(isBack ? edge.child : edge.parent);
  }
  return way;
}

/** Adds a value to the list that stands under a key. */
export const addTo = <K, V>(lists: Map<K, V[]>, key: K, value: V): void => {
  const list = lists.get(key);
  if (list) list.push(value);
  else lists.set(key, [value]);
};
