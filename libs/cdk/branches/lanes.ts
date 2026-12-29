import type { BranchLines } from "./branch-lines.ts";
import { addTo } from "./history.ts";
import type { BranchesCommit, BranchesLine } from "./types.ts";

/** What is needed to find a free lane for each branch. */
interface LanePlan {
  /** The branches, which get their lane here. */
  branches: BranchLines;
  /** Name of the main branch, which has a lane of its own. */
  main: string;
  /** The commits that have a row, from the top down. */
  shown: readonly BranchesCommit[];
  /** Every commit by its id, also those put away. */
  commits: ReadonlyMap<string, BranchesCommit>;
}

/** The rows that a branch runs through, by their number from the top. */
interface Span {
  /** Number of its first row. */
  from: number;
  /** Number of its last row. */
  to: number;
}

/** Gives every branch the first lane that is free from where it begins to where it ends. Returns the widest one. */
export function giveLanes(plan: LanePlan): number {
  const { branches, main, shown } = plan;
  const index = new Map(shown.map((commit, i) => [commit.id, i]));
  const joins = findJoins(plan);
  const taken: (Span & Pick<BranchesLine, "lane">)[] = [];
  let widest = 0;
  for (const line of branches.lines.values()) {
    const own = branches.own.get(line.name);
    if (line.name === main || line.isFolded || !own) continue;
    const { from, to } = spanOf(plan, own, joins.get(line.name) ?? [], index);
    let lane = 1;
    while (taken.some((other) => other.lane === lane && other.from < to && from < other.to)) lane++;
    taken.push({ lane, from, to });
    line.lane = lane;
    widest = Math.max(widest, lane);
  }
  return widest;
}

/** Finds the rows where a branch ends in a merge of another one. */
function findJoins({ commits, shown }: LanePlan): Map<string, number[]> {
  const joins = new Map<string, number[]>();
  shown.forEach((commit, row) => {
    for (const parent of commit.parents.slice(1)) {
      const branch = commits.get(parent)?.branch;
      if (branch !== undefined && branch !== commit.branch) addTo(joins, branch, row);
    }
  });
  return joins;
}

/** Finds the rows between the commit a branch stands on and its last merge. */
function spanOf(
  { branches, commits, shown }: LanePlan,
  own: readonly BranchesCommit[],
  joins: readonly number[],
  index: ReadonlyMap<string, number>,
): Span {
  /** Row of the commit below, or the end of the list when that is older. */
  const rowBelow = ({ parents: [first] }: BranchesCommit, row: number): number => {
    if (first === undefined) return row;
    return commits.has(first) ? (index.get(branches.seen(first)) ?? row) : shown.length;
  };
  let from = Math.min(Infinity, ...joins);
  let to = 0;
  for (const commit of own) {
    const row = index.get(commit.id)!;
    from = Math.min(from, row);
    to = Math.max(to, row, rowBelow(commit, row));
  }
  return { from, to };
}
