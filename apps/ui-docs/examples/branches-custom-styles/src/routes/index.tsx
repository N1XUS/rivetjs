import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";

export const head = { title: "Branches: Tailwind CSS" };

// #region demo
const branches: BranchesBranch[] = [
  { name: "main", tip: "9f31c07" },
  { name: "photos", tip: "4be82d1", color: "light-dark(#a35c00, #f0b252)" },
];
const commits: BranchesCommit[] = [
  { id: "9f31c07", title: "Faster search", description: "Noor, 2 h ago", branch: "main", parents: ["71d0b3a"] },
  { id: "4be82d1", title: "Load photos late", description: "Mika, 3 h ago", branch: "photos", parents: ["e25f946"] },
  { id: "71d0b3a", title: "Fix the time zone", description: "Noor, Tuesday", branch: "main", parents: ["b8846fc"] },
  { id: "e25f946", title: "Add photos of the piers", description: "Mika, Tuesday", branch: "photos", parents: ["b8846fc"] },
  { id: "b8846fc", title: "Show delays in amber", description: "Noor, Monday", branch: "main", parents: [] },
];

export function CustomStyles() {
  return (
    <Branches
      class="max-w-md rounded-lg font-mono text-xs/4 [--branches-line-0:light-dark(#0b8577,#3ecfb8)] [--branches-row:38px]"
      branches={branches}
      commits={commits}
      current="main"
    >
      <Branches.Graph>
        {(commit) => (
          <Branches.Commit commit={commit()}>
            <Branches.Text />
            <Branches.Names>{(end) => <Branches.Name class="rounded-md" branch={end().branch} />}</Branches.Names>
          </Branches.Commit>
        )}
      </Branches.Graph>
    </Branches>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
