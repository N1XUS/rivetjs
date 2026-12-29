import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";

/** Plain data, the newest commit first. */
export interface History {
  commits: readonly BranchesCommit[];
  branches: readonly BranchesBranch[];
  current: string;
}

export const START: History = {
  current: "photos",
  branches: [
    { name: "main", tip: "9f31c07" },
    { name: "photos", tip: "4be82d1" },
    { name: "offline", tip: "c07a5e9" },
  ],
  commits: [
    { id: "c07a5e9", title: "Keep the timetable on the phone", description: "Ola, 1 h ago", branch: "offline", parents: ["71d0b3a"] },
    { id: "9f31c07", title: "Faster search", description: "Noor, 2 h ago", branch: "main", parents: ["71d0b3a"] },
    { id: "4be82d1", title: "Load photos late", description: "Mika, 3 h ago", branch: "photos", parents: ["e25f946"] },
    { id: "71d0b3a", title: "Fix the time zone", description: "Noor, Tuesday", branch: "main", parents: ["b8846fc"] },
    { id: "e25f946", title: "Add photos of the piers", description: "Mika, Tuesday", branch: "photos", parents: ["b8846fc"] },
    { id: "b8846fc", title: "Show delays in amber", description: "Noor, Monday", branch: "main", parents: ["0a6d2f5"] },
    { id: "0a6d2f5", title: "First version of the timetable", description: "Ola, Monday", branch: "main", parents: [] },
  ],
};

const newId = (): string => crypto.randomUUID().slice(0, 7);
const tipOf = (history: History, name: string): string => history.branches.find((branch) => branch.name === name)!.tip;
const moveTip = (history: History, name: string, tip: string): BranchesBranch[] =>
  history.branches.map((branch) => (branch.name === name ? { ...branch, tip } : branch));

export function commit(history: History, title: string): History {
  const tip = tipOf(history, history.current);
  const words = { title, description: "You, now" };
  // A new branch starts with an empty commit. The first real one takes its place and keeps its id.
  if (history.commits.some(({ id, state }) => id === tip && state === "empty"))
    return { ...history, commits: history.commits.map((each) => (each.id === tip ? { ...each, ...words, state: undefined } : each)) };
  const id = newId();
  return {
    ...history,
    commits: [{ id, ...words, branch: history.current, parents: [tip] }, ...history.commits],
    branches: moveTip(history, history.current, id),
  };
}

export function branchFrom(history: History, parent: string, name: string): History {
  const id = newId();
  return {
    commits: [{ id, title: "", branch: name, parents: [parent], state: "empty" }, ...history.commits],
    branches: [...history.branches, { name, tip: id }],
    current: name,
  };
}

/** A commit with two parents. With files that differ it waits for an answer. */
export function merge(history: History, from: string, into: string, differs?: string): History {
  const id = newId();
  const words = differs ? { title: `Merging ${from}`, description: differs, state: "stopped" as const } : { title: `Merge ${from}`, description: "You, now" };
  return {
    commits: [{ id, ...words, branch: into, parents: [tipOf(history, into), tipOf(history, from)] }, ...history.commits],
    branches: moveTip(history, into, id),
    current: into,
  };
}

/** The branch begins at the end of the main one: its commits go on top. */
export function catchUp(history: History, name: string): History {
  const own = history.commits.filter(({ branch }) => branch === name);
  const first = own.at(-1);
  return {
    ...history,
    commits: [
      ...own.map((each) => (each === first ? { ...each, parents: [tipOf(history, "main"), ...each.parents.slice(1)] } : each)),
      ...history.commits.filter(({ branch }) => branch !== name),
    ],
  };
}
