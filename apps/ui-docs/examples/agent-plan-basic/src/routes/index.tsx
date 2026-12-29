import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import type { AgentPlanStatus, AgentPlanStep } from "@rivetjs/ui/agent-plan";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AgentPlan: Usage" };

// #region demo
/** The plan after `tick` pieces of work. The third step takes three. */
const planAt = (tick: number): AgentPlanStep[] => {
  const status = (from: number, to: number): AgentPlanStatus => (tick >= to ? "done" : tick >= from ? "running" : "pending");
  return [
    { id: "read", title: "Read the current login code", status: status(0, 1) },
    { id: "create", title: "Create the sessions table", status: status(1, 2) },
    {
      id: "move",
      title: "Move users to the new table",
      status: status(2, 5),
      steps: [
        { id: "copy", title: "Copy 12,480 rows", status: status(2, 3) },
        { id: "check", title: "Check the row counts", status: status(3, 4) },
        { id: "switch", title: "Switch reads over", status: status(4, 5) },
      ],
    },
    { id: "page", title: "Update the sign-in page", status: status(5, 6) },
    { id: "test", title: "Run the tests", status: status(6, 7) },
  ];
};

function LoginPlan() {
  const tick = signal(0);
  let timer: ReturnType<typeof setInterval> | undefined;
  const run = () => {
    clearInterval(timer);
    tick.set(0);
    timer = setInterval(() => {
      tick.update((value) => value + 1);
      if (tick() >= 7) clearInterval(timer);
    }, 600);
  };
  clientEffect(run, { when: "visible" });
  onCleanup(() => clearInterval(timer));
  return (
    <div class="flex w-full max-w-md flex-col items-center gap-4">
      <AgentPlan id="plan" title="Move login to sessions" steps={planAt(tick())}>
        <BorderBeam isActive={tick() < 7} />
      </AgentPlan>
      <Button id="plan-again" variant="secondary" isDisabled={tick() < 7} onPress={run}>
        Run again
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <LoginPlan />
    </div>
  );
}
