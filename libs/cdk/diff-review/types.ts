/** Lines that are the same in both texts. */
export interface DiffSame {
  /** Tells this part from a change and a gap. */
  readonly kind: "same";
  /** Names the part by its first line in the old text. */
  readonly id: string;
  /** The lines without their line ends. */
  readonly lines: readonly string[];
  /** Number of the first line in the old text, from 1. */
  readonly before: number;
  /** Number of the first line in the new text, from 1. */
  readonly after: number;
}

/** Lines that somebody has replaced, added or taken away. */
export interface DiffChange {
  /** Tells this part from equal lines and a gap. */
  readonly kind: "change";
  /** Where it begins in the old text: it stays the same while more changes come after it. */
  readonly id: string;
  /** The old lines, which are left when the change is undone. */
  readonly removed: readonly string[];
  /** The new lines, which are left when the change is kept. */
  readonly added: readonly string[];
  /** Number of its first line in the old text, from 1. */
  readonly before: number;
  /** Number of its first line in the new text, from 1. */
  readonly after: number;
}

/** Lines that a patch leaves out and nobody can show. */
export interface DiffGap {
  /** Tells this part from equal lines and a change. */
  readonly kind: "gap";
  /** Names the part by its first line in the old text. */
  readonly id: string;
  /** How many lines are not said. */
  readonly count: number;
  /** Number of the first line in the old text, from 1. */
  readonly before: number;
  /** Number of the first line in the new text, from 1. */
  readonly after: number;
}

/** One piece of a compared text. All parts in order make the whole. */
export type DiffPart = DiffSame | DiffChange | DiffGap;

/** The answer to a change: the new lines stay, or the old ones come back. */
export type DiffDecision = "kept" | "undone";

/** The answers by the `id` of the change. A change that is not in it waits for one. */
export type DiffDecisions = Readonly<Record<string, DiffDecision>>;

/** One file of a patch with its parts. */
export interface DiffFile {
  /** The name after the change, or before it when the file is deleted. */
  readonly file: string;
  /** The parts of the file, for `resolveDiff` or a `DiffReview`. */
  readonly parts: DiffPart[];
}
