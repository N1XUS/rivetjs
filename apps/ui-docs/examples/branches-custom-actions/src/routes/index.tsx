import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";

export const head = { title: "Branches: Custom Actions" };

// #region demo
const branches: BranchesBranch[] = [
  { name: "photos", tip: "4be82d1" },
  { name: "trunk", tip: "9f31c07" },
];
const commits: BranchesCommit[] = [
  { id: "9f31c07", title: "Faster search", description: "Noor, 2 h ago", branch: "trunk", parents: ["71d0b3a"] },
  { id: "4be82d1", title: "Load photos late", description: "Mika, 3 h ago", branch: "photos", parents: ["b8846fc"] },
  { id: "71d0b3a", title: "Fix the time zone", description: "Noor, Tuesday", branch: "trunk", parents: ["b8846fc"] },
  { id: "b8846fc", title: "Show delays in amber", description: "Noor, Monday", branch: "trunk", parents: [] },
];
const files: Record<string, readonly [name: string, lines: number][]> = {
  "9f31c07": [
    ["search.ts", 48],
    ["search.test.ts", 31],
  ],
  "4be82d1": [
    ["pier.tsx", 12],
    ["photo.tsx", 27],
  ],
  "71d0b3a": [["clock.ts", 6]],
  b8846fc: [["delays.css", 9]],
};

export function CustomActions() {
  return (
    <Branches
      class="max-w-md"
      branches={branches}
      commits={commits}
      current="trunk"
      defaultOpened="9f31c07"
      mainBranch="trunk"
      openRows={(commit) => 0.9 + files[commit.id]!.length * 0.55}
    >
      <Branches.Graph>
        {(commit) => (
          <Branches.Commit commit={commit()}>
            <Branches.Text />
            <Branches.Names />
            <Branches.Actions class="flex-col">
              {files[commit().id]!.map(([name, lines]) => (
                <span class="text-sm text-muted">
                  <span class="font-mono text-foreground">{name}</span> {`${lines} lines`}
                </span>
              ))}
              <Branches.CopyId />
            </Branches.Actions>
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
      <CustomActions />
    </div>
  );
}
