import { onCleanup, signal } from "@rivetjs/reactivity";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import type { AgentPlanStep } from "@rivetjs/ui/agent-plan";

export const head = { title: "AgentPlan: Retry" };

// #region demo
const PLAN: AgentPlanStep[] = [
  { id: "read", title: "Read customers.csv", status: "done" },
  { id: "copy", title: "Copy 12,480 rows", status: "failed", detail: "Lost connection after 8,200 rows" },
  { id: "check", title: "Check the row counts", status: "pending" },
];

function ImportPlan() {
  const steps = signal(PLAN);
  const timers: ReturnType<typeof setTimeout>[] = [];
  onCleanup(() => timers.forEach(clearTimeout));
  const change = (id: string, next: Partial<AgentPlanStep>) => steps.update((list) => list.map((step) => (step.id === id ? { ...step, ...next } : step)));
  const retry = (step: AgentPlanStep) => {
    change(step.id, { status: "running", detail: "Going on from row 8,201" });
    timers.push(
      setTimeout(() => {
        change("copy", { status: "done", detail: undefined });
        change("check", { status: "running" });
      }, 2000),
      setTimeout(() => change("check", { status: "done" }), 3200),
    );
  };
  return <AgentPlan id="import" class="max-w-md" title="Import customers" steps={steps()} onRetry={retry} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ImportPlan />
    </div>
  );
}
