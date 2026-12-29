import { onCleanup, signal } from "@rivetjs/reactivity";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import type { AgentPlanStep } from "@rivetjs/ui/agent-plan";

export const head = { title: "AgentPlan: Retry" };

// #region demo
const TOTAL = 12480;
const COUNTS = [8730, 9260, 9910, 10480, 11020, 11650, 12130, TOTAL];
const rows = (count: number) => count.toLocaleString("en");

const PLAN: AgentPlanStep[] = [
  { id: "read", title: "Read customers.csv", status: "done", detail: `${rows(TOTAL)} rows` },
  { id: "copy", title: "Copy the rows", status: "failed", detail: "Lost connection after 8,200", progress: 8200 / TOTAL },
  { id: "check", title: "Check the counts", status: "pending", detail: "Waits for the copy" },
];

function ImportPlan() {
  const steps = signal(PLAN);
  let timers: ReturnType<typeof setTimeout>[] = [];
  onCleanup(() => timers.forEach(clearTimeout));
  const change = (id: string, next: Partial<AgentPlanStep>) => steps.update((list) => list.map((step) => (step.id === id ? { ...step, ...next } : step)));
  const retry = () => {
    timers.forEach(clearTimeout);
    change("copy", { status: "running", detail: `8,200 of ${rows(TOTAL)}` });
    timers = COUNTS.map((count, i) => setTimeout(() => change("copy", { detail: `${rows(count)} of ${rows(TOTAL)}`, progress: count / TOTAL }), 560 + i * 240));
    timers.push(
      setTimeout(() => {
        change("copy", { status: "done", detail: `${rows(TOTAL)} rows` });
        change("check", { status: "running", detail: "Comparing both sides", progress: 0.4 });
      }, 2700),
      setTimeout(() => change("check", { status: "done", detail: "Nothing missing" }), 4100),
    );
  };
  return <AgentPlan id="import" class="max-w-sm" title="Import customers" steps={steps()} onRetry={retry} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ImportPlan />
    </div>
  );
}
