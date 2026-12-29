import { signal } from "@rivetjs/reactivity";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AgentPlan: Controlled" };

// #region demo
function BuildPlan() {
  const isOpen = signal(true);
  const isStopped = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <AgentPlan.Root
        id="build"
        title="Build the release"
        isExpanded={isOpen}
        steps={[
          { id: "test", title: "Run the tests", status: "done", detail: "312 passed" },
          {
            id: "pack",
            title: "Pack the files",
            status: isStopped() ? "waiting" : "running",
            detail: isStopped() ? "Stopped by you" : "6 packages",
            progress: 0.5,
          },
          { id: "sign", title: "Sign them", status: "pending" },
        ]}
      >
        <AgentPlan.Header
          action={() => (
            <Button id="stop" size="sm" variant="secondary" onPress={() => isStopped.update((stopped) => !stopped)}>
              {isStopped() ? "Go on" : "Stop"}
            </Button>
          )}
        />
        <AgentPlan.Progress />
        <AgentPlan.Content>
          <AgentPlan.List />
        </AgentPlan.Content>
      </AgentPlan.Root>
      <Button id="fold" variant="secondary" onPress={() => isOpen.update((open) => !open)}>
        {isOpen() ? "Hide the steps" : "Show the steps"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <BuildPlan />
    </div>
  );
}
