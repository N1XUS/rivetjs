import { signal } from "@rivetjs/reactivity";
import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";

export const head = { title: "Branches: Graph Only" };

// #region demo
const branches: BranchesBranch[] = [
  { name: "main", tip: "9f31c07" },
  { name: "photos", tip: "4be82d1" },
];
const commits: BranchesCommit[] = [
  { id: "9f31c07", title: "Faster search", description: "Noor, 2 h ago", branch: "main", parents: ["71d0b3a"] },
  { id: "4be82d1", title: "Load photos late", description: "Mika, 3 h ago", branch: "photos", parents: ["e25f946"] },
  { id: "71d0b3a", title: "Fix the time zone", description: "Noor, Tuesday", branch: "main", parents: ["b8846fc"] },
  { id: "e25f946", title: "Add photos of the piers", description: "Mika, Tuesday", branch: "photos", parents: ["b8846fc"] },
  { id: "b8846fc", title: "Show delays in amber", description: "Noor, Monday", branch: "main", parents: [] },
];

export function GraphOnly() {
  const current = signal("main");
  return (
    <Branches class="max-w-md" branches={branches} commits={commits} current={current()} onSwitch={(name) => current.set(name)}>
      <Branches.Graph />
    </Branches>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <GraphOnly />
    </div>
  );
}
