import { gather } from "./steps.ts";
import type { Step } from "./steps.ts";
import type { DiffFile, DiffPart } from "./types.ts";

/** Start and length of a hunk in the old text, then its length in the new one. */
const HUNK = /^@@ -(\d+)(?:,(\d+))? \+\d+(?:,(\d+))? @@/;

/** A file of the patch that is still being read. */
interface OpenFile {
  /** The file with the parts that are read already. */
  readonly file: DiffFile;
  /** Adds the lines of a hunk that starts at this line of the old text. */
  add(line: number, steps: readonly Step[]): void;
  /** Adds what stands after the last hunk, when the old text is known. */
  finish(): void;
}

/**
 * Reads the files of a unified diff, as git and models write it. `before` gives the old text of a file: with it the lines the patch
 * leaves out are there too, and `resolveDiff` can write the whole file.
 */
export function readPatch(patch: string, before?: (file: string) => string | undefined): DiffFile[] {
  const files: DiffFile[] = [];
  const lines = patch.split("\n");
  let open: OpenFile | undefined;
  /** Starts the next file and adds it to the result. */
  const start = (name: string, text?: string): OpenFile => {
    open?.finish();
    open = openFile(name, text?.split("\n"));
    files.push(open.file);
    return open;
  };

  for (let at = 0; at < lines.length; at++) {
    const line = lines[at]!;
    const below = lines[at + 1];
    if (line.startsWith("--- ") && below?.startsWith("+++ ")) {
      const name = nameOfFile(nameIn(line), nameIn(below));
      start(name, before?.(name));
      at++;
      continue;
    }
    const hunk = HUNK.exec(line);
    if (!hunk) continue;
    const [first, olds, news] = [Number(hunk[1]), Number(hunk[2] ?? 1), Number(hunk[3] ?? 1)];
    const { steps, end } = readHunk(lines, at + 1, olds, news);
    // A patch for one file may come without its name. "-7,0" stands for lines that come after line 7.
    (open ?? start("")).add(first + (olds ? 0 : 1), steps);
    at = end;
  }
  open?.finish();
  return files;
}

/** Reads the name in a line that starts with `---` or `+++`. */
const nameIn = (line: string): string =>
  line
    .slice(4)
    .replace(/\t.*$/, "")
    .replace(/^"(.*)"$/, "$1");

/** Picks the name to show from the old and the new one, without the `a/` and `b/` of git. */
function nameOfFile(old: string, next: string): string {
  const name = next === "/dev/null" ? old : next;
  const isFromGit = old.startsWith("a/") || next.startsWith("b/");
  return isFromGit ? name.replace(/^[ab]\//, "") : name;
}

/** Creates a file that hunks are added to. `known` are the lines of its old text. */
function openFile(name: string, known: readonly string[] | undefined): OpenFile {
  const parts: DiffPart[] = [];
  let before = 1;
  let after = 1;

  /** Adds the lines up to this one, which the patch leaves out. */
  const skipTo = (line: number): void => {
    const count = line - before;
    if (count <= 0) return;
    parts.push(
      known
        ? { kind: "same", id: `same-${before}`, lines: known.slice(before - 1, line - 1), before, after }
        : { kind: "gap", id: `gap-${before}`, count, before, after },
    );
    before += count;
    after += count;
  };

  const open: OpenFile = {
    file: { file: name, parts },
    add(line, steps) {
      skipTo(line);
      parts.push(...gather(steps, before, after));
      before += steps.filter(([kind]) => kind !== "+").length;
      after += steps.filter(([kind]) => kind !== "-").length;
    },
    finish() {
      if (known) skipTo(known.length + 1);
    },
  };
  return open;
}

/** The lines of a hunk and the place of the last one that was read. */
interface HunkLines {
  /** The lines with what the patch says about each. */
  steps: Step[];
  /** The index of the last line that was looked at. */
  end: number;
}

/** Reads a hunk from its first line on, until it has as many old and new lines as it says. */
function readHunk(lines: readonly string[], from: number, olds: number, news: number): HunkLines {
  const steps: Step[] = [];
  let at = from;
  for (; at < lines.length && (olds > 0 || news > 0); at++) {
    const line = lines[at]!;
    // An editor may have taken the space of an empty line away.
    const kind = line[0] ?? " ";
    if (kind === "\\") continue;
    if (kind !== "+" && kind !== "-" && kind !== " ") return { steps, end: at };
    steps.push([kind, line.slice(1)]);
    if (kind !== "+") olds--;
    if (kind !== "-") news--;
  }
  return { steps, end: at - 1 };
}
