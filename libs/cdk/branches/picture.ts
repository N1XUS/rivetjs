import { createBranchLines } from "./branch-lines.ts";
import type { BranchLines } from "./branch-lines.ts";
import { giveLanes } from "./lanes.ts";
import type {
  BranchesCommit,
  BranchesEdge,
  BranchesPlace,
  BranchesPlan,
  BranchesRow,
  BranchesView,
} from "./types.ts";
import { BRANCHES_ROW } from "./units.ts";

/** Width of a lane, in units. */
const LANE = 20;
/** The first lane, and what is left between the last one and the words. */
const EDGE = 20;
/** Room over the first row. */
const TOP = 8;
/** Room under the last row, for lines that run out of the list. */
const BOTTOM = 12;
/** How much an open commit grows when the app does not say. */
const OPEN_ROWS = 0.95;

/** What the steps of the picture share. */
interface Draft {
  /** What the app asked for. */
  plan: BranchesPlan;
  /** Every commit by its id. */
  commits: ReadonlyMap<string, BranchesCommit>;
  /** Every branch, with its lane once the lanes are given. */
  branches: BranchLines;
  /** Where the dots stand, filled step by step. */
  places: Map<string, BranchesPlace>;
}

/** Says what stands where. The server and the browser get the same picture from it. */
export function branchesView(plan: BranchesPlan): BranchesView {
  const main = plan.mainBranch ?? plan.branches[0]?.name ?? plan.commits[0]?.branch ?? "";
  const commits = new Map(plan.commits.map((commit) => [commit.id, commit]));
  const branches = createBranchLines(plan, main, commits);
  const { lines } = branches;
  const draft: Draft = { plan, commits, branches, places: new Map() };

  const shown = [...commits.values()].filter((commit) => !lines.get(commit.branch)!.isFolded);
  const widest = giveLanes({ branches, main, shown, commits });
  const { rows, height } = placeRows(draft, shown);
  placeHidden(draft, height);
  const edges = drawEdges(draft, height);
  // The main branch is drawn over the others.
  edges.sort((a, b) => Number(a.branch === main) - Number(b.branch === main));
  return {
    main,
    current: plan.current,
    rows,
    places: draft.places,
    commits,
    edges,
    lines,
    height,
    indent: EDGE + widest * LANE + EDGE,
  };
}

/** The rows of a picture, and how much room they take. */
interface PlacedRows {
  /** Every row by the id of its commit. */
  rows: Map<string, BranchesRow>;
  /** Height of the picture, with the room under the last row. */
  height: number;
}

/** Puts the rows one under the other. Returns them with the height of the picture. */
function placeRows(draft: Draft, shown: readonly BranchesCommit[]): PlacedRows {
  const { branches, places, plan } = draft;
  const { folds, names } = findEnds(draft);
  const rows = new Map<string, BranchesRow>();
  let y = TOP;
  for (const commit of shown) {
    const line = branches.lines.get(commit.branch)!;
    const isOpen = plan.opened === commit.id;
    const height = BRANCHES_ROW + (isOpen ? growthOf(plan, commit) : 0);
    places.set(commit.id, { x: EDGE + line.lane * LANE, y: y + BRANCHES_ROW / 2, isHidden: false });
    rows.set(commit.id, {
      commit,
      color: line.color,
      names: names.get(commit.id) ?? [],
      folds: folds.get(commit.id) ?? [],
      isOpen,
      size: height / BRANCHES_ROW,
    });
    y += height;
  }
  return { rows, height: y + BOTTOM };
}

/** How much higher a commit gets when it is open, in units. */
const growthOf = ({ openRows }: BranchesPlan, commit: BranchesCommit): number =>
  Math.round((typeof openRows === "function" ? openRows(commit) : (openRows ?? OPEN_ROWS)) * BRANCHES_ROW);

/** What stands at the end of the rows, by the id of their commit. */
interface Ends {
  /** Branches that end at the commit. */
  names: Map<string, string[]>;
  /** Merged branches that can be put away into it. */
  folds: Map<string, string[]>;
}

/** Finds the names and the fold buttons of each row, those of the main branch last. */
function findEnds({ branches, commits, plan }: Draft): Ends {
  const { lines, own, seen, upwards } = branches;
  const known = new Set(plan.branches.map((branch) => branch.name));
  const ends: Ends = { names: new Map(), folds: new Map() };
  for (const line of lines.values()) {
    const { mergedBy, name, tip } = line;
    if (tip === undefined || !commits.has(tip)) continue;
    // The name goes into the merge, unless somebody is still on the branch.
    if (known.has(name) && (mergedBy === undefined || name === plan.current))
      addFirst(ends.names, seen(tip), name);
    const [, ...above] = upwards(line);
    if (mergedBy !== undefined && own.has(name) && !above.some((each) => each.isFolded))
      addFirst(ends.folds, mergedBy, name);
  }
  return ends;
}

/** Puts a name before the others that stand under an id. */
const addFirst = (lists: Map<string, string[]>, id: string, name: string): void => {
  const list = lists.get(id);
  if (list) list.unshift(name);
  else lists.set(id, [name]);
};

/** Puts commits without a row into the dot of their merge. */
function placeHidden({ branches, commits, places }: Draft, height: number): void {
  for (const id of commits.keys()) {
    if (places.has(id)) continue;
    const place = places.get(branches.seen(id)) ?? { x: EDGE, y: height };
    places.set(id, { ...place, isHidden: true });
  }
}

/** Draws a line for every parent of every commit. One that is older than the list ends at its lower edge. */
function drawEdges({ branches, commits, places }: Draft, height: number): BranchesEdge[] {
  const edges: BranchesEdge[] = [];
  for (const commit of commits.values())
    commit.parents.forEach((parent, i) => {
      const isKnown = commits.has(parent);
      if (!isKnown && i) return;
      const end = isKnown ? parent : beyond(commit.id);
      if (!isKnown) places.set(end, { ...places.get(commit.id)!, y: height });
      const branch = i ? commits.get(parent)!.branch : commit.branch;
      edges.push({
        key: `${commit.id}/${i}`,
        child: commit.id,
        parent: end,
        isMerge: i > 0,
        branch,
        color: branches.lines.get(branch)!.color,
      });
    });
  return edges;
}

/** Id of the end of a line that is older than the list. No commit can have it. */
const beyond = (id: string): string => `${id}\n`;
