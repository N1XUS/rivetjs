import { Subagents, useSubagents } from "@rivetjs/ui/subagents";
import type { Subagent } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: Custom Layout" };

// #region demo
const AGENTS: Subagent[] = [
  { id: "flats", name: "Flats", status: "done", detail: "3 fit your budget" },
  { id: "movers", name: "Movers", status: "done", detail: "€640, half a day" },
  { id: "schools", name: "Schools", status: "running", detail: "Checking free places" },
];

function Summary() {
  const { done } = useSubagents();
  return (
    <p id="summary" class="m-0 border-t border-separator px-4 py-3 text-sm text-muted">
      {done()} answers so far
    </p>
  );
}

export function CustomLayout() {
  return (
    <Subagents class="max-w-md" agents={AGENTS} title="Getting ready to move">
      <Subagents.Header>
        <Subagents.Title />
      </Subagents.Header>
      <Subagents.List />
      <Summary />
    </Subagents>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomLayout />
    </div>
  );
}
