import { signal } from "@rivetjs/reactivity";
import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "Branches: Controlled" };

// #region demo
const branches: BranchesBranch[] = [
  { name: "main", tip: "d41f8a2" },
  { name: "photos", tip: "4be82d1" },
];
const commits: BranchesCommit[] = [
  { id: "d41f8a2", title: "Merge photos", description: "Noor, 1 h ago", branch: "main", parents: ["71d0b3a", "4be82d1"] },
  { id: "4be82d1", title: "Load photos late", description: "Mika, 3 h ago", branch: "photos", parents: ["e25f946"] },
  { id: "71d0b3a", title: "Fix the time zone", description: "Noor, Tuesday", branch: "main", parents: ["b8846fc"] },
  { id: "e25f946", title: "Add photos of the piers", description: "Mika, Tuesday", branch: "photos", parents: ["b8846fc"] },
  { id: "b8846fc", title: "Show delays in amber", description: "Noor, Monday", branch: "main", parents: [] },
];

export function Controlled() {
  const folded = signal<readonly string[]>(["photos"]);
  const opened = signal<string | null>("d41f8a2");
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <Branches branches={branches} commits={commits} current="main" folded={folded} opened={opened}>
        <Branches.Graph />
      </Branches>
      <div class="flex gap-2">
        <Button size="sm" variant="tertiary" onPress={() => folded.set(folded().length ? [] : ["photos"])}>
          {folded().length ? "Unfold photos" : "Fold photos"}
        </Button>
        <Button isDisabled={opened() === null} size="sm" variant="tertiary" onPress={() => opened.set(null)}>
          Close the commit
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
