import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Branches } from "@rivetjs/ui/branches";
import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";
import { CircleCheck, CircleX } from "lucide";

export const head = { title: "Branches: Custom Commit" };

// #region demo
const branches: BranchesBranch[] = [
  { name: "main", tip: "9f31c07" },
  { name: "photos", tip: "4be82d1" },
];
const commits: BranchesCommit[] = [
  { id: "9f31c07", title: "Faster search", branch: "main", parents: ["71d0b3a"] },
  { id: "4be82d1", title: "Load photos late", branch: "photos", parents: ["b8846fc"] },
  { id: "71d0b3a", title: "Fix the time zone", branch: "main", parents: ["b8846fc"] },
  { id: "b8846fc", title: "Show delays in amber", branch: "main", parents: [] },
];
const details: Record<string, { who: string; pull: number; isPassed: boolean }> = {
  "9f31c07": { who: "Noor", pull: 48, isPassed: true },
  "4be82d1": { who: "Mika", pull: 47, isPassed: false },
  "71d0b3a": { who: "Noor", pull: 45, isPassed: true },
  b8846fc: { who: "Ola", pull: 41, isPassed: true },
};

function Row(props: { id: string }) {
  const { isPassed, pull, who } = details[props.id]!;
  return (
    <span class="flex items-center gap-3">
      <Avatar class="size-7 text-xs">
        <Avatar.Fallback>{who[0]}</Avatar.Fallback>
      </Avatar>
      <span class="min-w-0 flex-1">
        <Branches.Title />
        <span class="flex items-center gap-1 text-xs text-muted">
          <Icon class={isPassed ? "size-3.5 text-success" : "size-3.5 text-danger"} icon={isPassed ? CircleCheck : CircleX} />
          {isPassed ? "Checks passed" : "A check failed"}
          <a class="text-accent-soft-foreground underline" href={`#pull-${pull}`}>{`#${pull}`}</a>
        </span>
      </span>
    </span>
  );
}

export function CustomCommit() {
  const current = signal("photos");
  return (
    <Branches class="max-w-md text-base/6" branches={branches} commits={commits} current={current()} onSwitch={(name) => current.set(name)}>
      <Branches.Graph>
        {(commit) => (
          <Branches.Commit commit={commit()}>
            <Branches.Text>
              <Row id={commit().id} />
            </Branches.Text>
            <Branches.Names />
            <Branches.Actions />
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
      <CustomCommit />
    </div>
  );
}
