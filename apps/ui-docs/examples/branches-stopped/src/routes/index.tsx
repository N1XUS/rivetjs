import { signal } from "@rivetjs/reactivity";
import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";

export const head = { title: "Branches: A Merge That Stops" };

// #region demo
const before: BranchesCommit[] = [
  { id: "9f31c07", title: "Faster search", description: "Noor, 2 h ago", branch: "main", parents: ["b8846fc"] },
  { id: "4be82d1", title: "Load photos late", description: "Mika, 3 h ago", branch: "photos", parents: ["e25f946"] },
  { id: "e25f946", title: "Add photos of the piers", description: "Mika, Tuesday", branch: "photos", parents: ["b8846fc"] },
  { id: "b8846fc", title: "Show delays in amber", description: "Noor, Monday", branch: "main", parents: [] },
];
const parents = ["9f31c07", "4be82d1"];
const stopped: BranchesCommit = { id: "d41f8a2", title: "Merging photos", description: "2 files differ", branch: "main", parents, state: "stopped" };
const merged: BranchesCommit = { id: "d41f8a2", title: "Merge photos", description: "You, now", branch: "main", parents };

export function Stopped() {
  const commits = signal<readonly BranchesCommit[]>([stopped, ...before]);
  const branches = (): BranchesBranch[] => [
    { name: "main", tip: commits()[0]!.id },
    { name: "photos", tip: "4be82d1" },
  ];
  return (
    <Branches
      class="max-w-md"
      branches={branches()}
      commits={commits()}
      current={commits()[0]!.id === "d41f8a2" ? "main" : "photos"}
      repository="ferry-times"
      onCancelMerge={() => commits.set(before)}
      onMerge={() => commits.set([stopped, ...before])}
      onResolveMerge={() => commits.set([merged, ...before])}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Stopped />
    </div>
  );
}
