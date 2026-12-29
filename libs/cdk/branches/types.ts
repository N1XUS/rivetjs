import type { Gesture } from "../gestures/index.tsx";

/** One commit, as the app knows it. */
export interface BranchesCommit {
  /** Tells the commit from the others. Keep it when the commit only changes. */
  id: string;
  /** First line of its message, shown on the row. */
  title: string;
  /** The second line of the row: who and when. */
  description?: string;
  /** Name of the branch it was made on. */
  branch: string;
  /** What it stands on, by id. The second one and those after it were merged into it. One that is not in the list is older than the list. */
  parents: readonly string[];
  /** `"empty"`: a branch without a commit of its own. `"stopped"`: a merge that waits for an answer. */
  state?: "empty" | "stopped";
}

/** One branch, which is a name for its last commit. */
export interface BranchesBranch {
  /** Name of the branch, which no other one has. */
  name: string;
  /** Id of the last commit on it. */
  tip: string;
  /** Any CSS colour, for its line and name. @default one of the five of the theme, in the order of the list */
  color?: string;
}

/** What the app has, and what of it should be seen. */
export interface BranchesPlan {
  /** All commits there are, the newest first. */
  commits: readonly BranchesCommit[];
  /** Merged ones too, as long as they should keep their name and colour. */
  branches: readonly BranchesBranch[];
  /** Name of the branch somebody is on. */
  current: string;
  /** The branch the others are compared with. @default the first of `branches` */
  mainBranch?: string;
  /** Names of merged branches whose commits are put away. */
  folded?: readonly string[];
  /** The commit that shows more, by id. */
  opened?: string | null;
  /** How much an open commit grows, in rows. @default 0.95 */
  openRows?: number | ((commit: BranchesCommit) => number);
}

/** A branch as it is drawn: its colour, its lane, and what became of it. */
export interface BranchesLine {
  /** Name of the branch, as the app wrote it. */
  name: string;
  /** Colour of its line, dots and name. */
  color: string;
  /** Which lane it runs in; `0` is the main branch. */
  lane: number;
  /** Its last commit, by id. */
  tip: string | undefined;
  /** The merge its last commit went into, by id. */
  mergedBy: string | undefined;
  /** Whether its commits are put away into the merge. */
  isFolded: boolean;
  /** Its commits, with those of the branches that were merged into it. */
  count: number;
}

/** Where the dot of a commit stands, in units. */
export interface BranchesPlace {
  /** The middle of its lane, from the start of the graph. */
  x: number;
  /** The middle of its row, from the top. */
  y: number;
  /** Put away: it stands in the dot of its merge. */
  isHidden: boolean;
}

/** One row of the list, for a commit that is not put away. */
export interface BranchesRow {
  /** The commit that is written in this row. */
  commit: BranchesCommit;
  /** Colour of the branch it was made on. */
  color: string;
  /** Branches that end here, in the order they are read. */
  names: readonly string[];
  /** Merged branches that can be put away into this commit. */
  folds: readonly string[];
  /** Whether it is the commit that shows more. */
  isOpen: boolean;
  /** Height in rows: `1`, and more while it is open. */
  size: number;
}

/** One line from a commit up to a commit that stands on it. */
export interface BranchesEdge {
  /** Tells the line from the others: the upper commit and the number of the parent. */
  key: string;
  /** Id of the upper, younger commit. */
  child: string;
  /** Id of the lower, older commit. */
  parent: string;
  /** From the second parent of a merge: it keeps its lane and bends at the end. */
  isMerge: boolean;
  /** The branch it is drawn for. */
  branch: string;
  /** Colour of that branch, for the line. */
  color: string;
}

/** The whole picture: what stands where, in units. */
export interface BranchesView {
  /** Name of the branch the others are compared with. */
  main: string;
  /** Name of the branch somebody is on. */
  current: string;
  /** The rows by commit id, from the top down. */
  rows: ReadonlyMap<string, BranchesRow>;
  /** Of every commit, and of the ends that run out of the list. */
  places: ReadonlyMap<string, BranchesPlace>;
  /** Every commit by its id, also those put away. */
  commits: ReadonlyMap<string, BranchesCommit>;
  /** The lines between the dots, those of the main branch last. */
  edges: readonly BranchesEdge[];
  /** Every branch by its name, also merged ones. */
  lines: ReadonlyMap<string, BranchesLine>;
  /** Height of the picture from the first row to the end. */
  height: number;
  /** Room of the lanes: the words begin here. */
  indent: number;
}

/** A merge that somebody is about to ask for. */
export interface BranchesPick {
  /** Name of the branch whose commits would be merged. */
  from: string;
  /** Name of the branch that would get them. */
  into: string;
}

/** What `attachBranches` needs, and what it tells the app. */
export interface BranchesOptions {
  /** What the page shows at this moment. */
  readonly view: BranchesView;
  /** Keeps names in their place: they cannot be dragged. */
  readonly isDisabled?: boolean | undefined;
  /** A name was let go over another one, or a merge that was begun by a key was confirmed. */
  onMerge?: ((from: string, into: string) => void) | undefined;
  /** Somebody looks for the branch to merge into, without a drag. `null`: no more. */
  onPick?: (pick: BranchesPick | null) => void;
}

/** What `attachBranches` gives back: the drag of a name, and what the page has to tell. */
export interface BranchesController extends Gesture {
  /** Another picture is about to be drawn. Any number of times before `refresh`. */
  before(next: BranchesView): void;
  /** The page shows the picture that was announced. */
  refresh(next: BranchesView): void;
  /** What comes next was asked for here: the list scrolls to the current commit if it cannot be seen. */
  follow(): void;
  /** `keydown`: arrows go from commit to commit; M on a name begins a merge, then arrows, Enter and Escape. */
  key(event: KeyboardEvent): void;
  /** Begins a merge without a drag. The next name that is pressed is the one it goes into. */
  startMerge(from: string): void;
  /** Whether a pressed name was the answer to `startMerge`. */
  pick(name: string): boolean;
}
