import { addTo } from "./history.ts";
import type { BranchesCommit, BranchesLine, BranchesPlan } from "./types.ts";

/** The theme has five colours for lines: one for the main branch, the others in turn. */
const OTHER_COLORS = 4;

/** Every branch once, and what is known about the commits on it. */
export interface BranchLines {
  /** Every branch by its name: the main one first, then in the order of the app. */
  lines: ReadonlyMap<string, BranchesLine>;
  /** The commits made on each branch, the newest first. */
  own: ReadonlyMap<string, readonly BranchesCommit[]>;
  /** A branch and those it went into, one after another. */
  upwards: (line: BranchesLine) => BranchesLine[];
  /** The commit somebody sees in place of this one, itself when it is not put away. */
  seen: (id: string) => string;
}

/** Collects the branches: those of the app, and those that only live on in their commits. */
export function createBranchLines(
  plan: BranchesPlan,
  main: string,
  commits: ReadonlyMap<string, BranchesCommit>,
): BranchLines {
  const own = new Map<string, BranchesCommit[]>();
  for (const commit of commits.values()) addTo(own, commit.branch, commit);
  const lines = listLines(plan, main, own);

  /** The branch that a merged one went into. */
  const into = (line: BranchesLine): BranchesLine | undefined =>
    line.mergedBy === undefined ? undefined : lines.get(commits.get(line.mergedBy)!.branch);
  /** Lists a branch and those it went into, each of them once. */
  const upwards = (line: BranchesLine): BranchesLine[] => {
    const way: BranchesLine[] = [];
    for (let next: BranchesLine | undefined = line; next && !way.includes(next); next = into(next))
      way.push(next);
    return way;
  };
  /** Follows a commit that is put away to the merge it is put away into. */
  const seen = (id: string): string => {
    const visited = new Set<string>();
    let next = id;
    while (!visited.has(next)) {
      const commit = commits.get(next);
      const line = commit && lines.get(commit.branch);
      if (!line?.isFolded) return next;
      visited.add(next);
      next = line.mergedBy!;
    }
    return id;
  };

  // A branch takes along what was merged into it, when it is put away and when it is counted.
  const wanted = new Set(plan.folded);
  for (const line of lines.values()) {
    const way = upwards(line);
    line.isFolded = way.some((each) => each.mergedBy !== undefined && wanted.has(each.name));
    for (const each of way.slice(1)) each.count += own.get(line.name)?.length ?? 0;
  }
  return { lines, own, upwards, seen };
}

/** Lists the branches with their colour and their merge, before any of them is put away. */
function listLines(
  plan: BranchesPlan,
  main: string,
  own: ReadonlyMap<string, readonly BranchesCommit[]>,
): Map<string, BranchesLine> {
  const merges = findMerges(plan.commits);
  const known = new Map(plan.branches.map((branch) => [branch.name, branch]));
  const lines = new Map<string, BranchesLine>();
  for (const name of new Set([main, ...known.keys(), ...own.keys()])) {
    const tip = known.get(name)?.tip ?? own.get(name)?.[0]?.id;
    const merge = name === main || tip === undefined ? undefined : merges.get(tip);
    lines.set(name, {
      name,
      color: known.get(name)?.color ?? themeColor(lines.size),
      lane: 0,
      tip,
      mergedBy: merge && merge.branch !== name ? merge.id : undefined,
      isFolded: false,
      count: own.get(name)?.length ?? 0,
    });
  }
  return lines;
}

/** Colour of the theme for a branch, by its place in the list. */
const themeColor = (index: number): string =>
  `var(--branches-line-${index ? 1 + ((index - 1) % OTHER_COLORS) : 0})`;

/** Finds the merge each merged commit went into, by the id of that commit. */
function findMerges(commits: readonly BranchesCommit[]): Map<string, BranchesCommit> {
  const merges = new Map<string, BranchesCommit>();
  for (const commit of commits) {
    if (commit.state === "stopped") continue;
    for (const parent of commit.parents.slice(1)) if (!merges.has(parent)) merges.set(parent, commit);
  }
  return merges;
}
