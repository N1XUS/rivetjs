import { Subagents } from "@rivetjs/ui/subagents";
import type { Subagent } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: Custom Styles" };

// #region demo
const AGENTS: Subagent[] = [
  { id: "flats", name: "Flats", status: "running", detail: "Comparing prices" },
  { id: "movers", name: "Movers", status: "pending" },
];

export function Styled() {
  return (
    <Subagents class="max-w-md border border-border shadow-none [--subagents-radius:8px]" agents={AGENTS}>
      <Subagents.Header class="bg-default" />
      <Subagents.List class="py-1">{({ agent }) => <Subagents.Item class="min-h-12 py-1 [--run-mark-size:16px]" agent={agent()} />}</Subagents.List>
    </Subagents>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Styled />
    </div>
  );
}
