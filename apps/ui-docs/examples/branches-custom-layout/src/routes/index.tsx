import { signal } from "@rivetjs/reactivity";
import { Branches, useBranches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "Branches: Custom Layout" };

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

/** Any component inside can read the state and ask for the same things. */
function MergeButton() {
  const { ahead, current, main, merge } = useBranches();
  return (
    <Button isDisabled={!ahead()} size="sm" onPress={() => merge(current(), main())}>
      {ahead() ? `Merge ${ahead()} commits` : "Nothing to merge"}
    </Button>
  );
}

export function CustomLayout() {
  const history = signal({ branches, commits, current: "photos" });
  return (
    <Branches
      class="max-w-md"
      branches={history().branches}
      commits={history().commits}
      current={history().current}
      onMerge={(from, into) => {
        const id = "d41f8a2";
        const tips = [into, from].map((name) => history().branches.find((branch) => branch.name === name)!.tip);
        history.set({
          current: into,
          commits: [{ id, title: `Merge ${from}`, description: "You, now", branch: into, parents: tips }, ...history().commits],
          branches: history().branches.map((branch) => (branch.name === into ? { name: into, tip: id } : branch)),
        });
      }}
      onSwitch={(current) => history.set({ ...history(), current })}
    >
      <div class="flex items-center gap-3 px-4 pt-4">
        <Branches.Status class="mb-0 min-w-0 flex-1" />
        <MergeButton />
      </div>
      <Branches.Graph />
    </Branches>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomLayout />
    </div>
  );
}
