import { Subagents } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: States" };

// #region demo
export function States() {
  return (
    <Subagents
      class="max-w-md"
      agents={[
        { id: "a", name: "Flats", status: "running" },
        { id: "b", name: "Movers", status: "waiting" },
        { id: "c", name: "Schools", status: "done" },
        { id: "d", name: "Power and water", status: "failed" },
        { id: "e", name: "New address", status: "pending" },
      ]}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <States />
    </div>
  );
}
