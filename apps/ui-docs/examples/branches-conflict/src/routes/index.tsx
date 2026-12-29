import { signal } from "@rivetjs/reactivity";
import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { ToggleButtonGroup } from "@rivetjs/ui/toggle-button-group";

export const head = { title: "Branches: Files That Differ" };

// #region demo
const before: BranchesCommit[] = [
  { id: "9f31c07", title: "Faster search", description: "Noor, 2 h ago", branch: "main", parents: ["b8846fc"] },
  { id: "4be82d1", title: "Load photos late", description: "Mika, 3 h ago", branch: "photos", parents: ["b8846fc"] },
  { id: "b8846fc", title: "Show delays in amber", description: "Noor, Monday", branch: "main", parents: [] },
];
const branches: BranchesBranch[] = [
  { name: "main", tip: "9f31c07" },
  { name: "photos", tip: "4be82d1" },
];
const FILES = ["pier.tsx", "search.ts"];

export function Conflict() {
  const history = signal({ branches, commits: before, current: "photos" });
  const answers = signal<Record<string, string>>({});
  const opened = signal<string | null>(null);
  const isStopped = () => history().commits[0]!.state === "stopped";
  const left = () => FILES.filter((file) => !answers()[file]).length;
  const merge = (words: Pick<BranchesCommit, "title" | "description" | "state">) => {
    opened.set(words.state ? "d41f8a2" : null);
    history.set({
      branches: [{ name: "main", tip: "d41f8a2" }, branches[1]!],
      commits: [{ id: "d41f8a2", branch: "main", parents: ["9f31c07", "4be82d1"], ...words }, ...history().commits.filter(({ id }) => id !== "d41f8a2")],
      current: "main",
    });
  };
  // On top of the main branch nothing differs any more.
  const isOnTop = () => history().commits[0]!.id === "4be82d1";
  return (
    <Branches
      class="h-[440px] max-w-md"
      branches={history().branches}
      commits={history().commits}
      current={history().current}
      opened={opened}
      openRows={(commit) => (commit.state === "stopped" ? FILES.length : 1)}
      repository="ferry-times"
      onCancelMerge={() => {
        answers.set({});
        opened.set(null);
        history.set({ branches, commits: before, current: "photos" });
      }}
      onCatchUp={() => history.set({ ...history(), commits: [{ ...before[1]!, parents: ["9f31c07"] }, before[0]!, before[2]!] })}
      onMerge={() =>
        merge(isOnTop() ? { title: "Merge photos", description: "You, now" } : { title: "Merging photos", description: "2 files differ", state: "stopped" })
      }
      onResolveMerge={() => merge({ title: "Merge photos", description: "You, now" })}
      onSwitch={(current) => history.set({ ...history(), current })}
    >
      <Branches.Header />
      <Branches.Graph>
        {(commit) => (
          <Branches.Commit commit={commit()}>
            <Branches.Text />
            <Branches.Names />
            <Branches.Actions class="flex-col">
              {commit().state === "stopped" ? (
                FILES.map((file) => (
                  <div class="flex w-full items-center justify-between gap-3 text-sm">
                    <span class="truncate font-mono">{file}</span>
                    <ToggleButtonGroup
                      aria-label={`Version of ${file}`}
                      selectionMode="single"
                      size="sm"
                      onSelectionChange={(keys) => answers.set({ ...answers(), [file]: String([...keys][0] ?? "") })}
                    >
                      <ToggleButton id="main">main</ToggleButton>
                      <ToggleButton id="photos">photos</ToggleButton>
                    </ToggleButtonGroup>
                  </div>
                ))
              ) : (
                <Branches.CopyId />
              )}
            </Branches.Actions>
          </Branches.Commit>
        )}
      </Branches.Graph>
      <Branches.Footer>
        <Branches.Status />
        <Branches.Buttons>
          <Branches.SideButton />
          <Branches.MainButton isDisabled={isStopped() && left() > 0} />
        </Branches.Buttons>
      </Branches.Footer>
    </Branches>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Conflict />
    </div>
  );
}
