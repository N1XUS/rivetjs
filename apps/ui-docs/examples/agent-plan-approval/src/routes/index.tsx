import { onCleanup, signal } from "@rivetjs/reactivity";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import type { AgentPlanStatus } from "@rivetjs/ui/agent-plan";
import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Rocket } from "lucide";

export const head = { title: "AgentPlan: Wait for a person" };

// #region demo
function ReleasePlan() {
  const publish = signal<AgentPlanStatus>("waiting");
  const announce = signal<AgentPlanStatus>("pending");
  const timers: ReturnType<typeof setTimeout>[] = [];
  onCleanup(() => timers.forEach(clearTimeout));
  const approve = () => {
    publish.set("running");
    timers.push(
      setTimeout(() => {
        publish.set("done");
        announce.set("running");
      }, 1800),
      setTimeout(() => announce.set("done"), 3400),
    );
  };
  return (
    <div class="flex w-full max-w-md flex-col gap-3">
      <AgentPlan
        id="release"
        title="Release version 4.2"
        steps={[
          { id: "test", title: "Run the tests", status: "done" },
          { id: "build", title: "Build the packages", status: "done" },
          { id: "publish", title: "Publish to the registry", status: publish() },
          { id: "announce", title: "Write the release notes", status: announce() },
        ]}
      >
        <BorderBeam isActive={publish() === "running" || announce() === "running"} />
      </AgentPlan>
      <ApprovalCard
        id="release-card"
        icon={Rocket}
        title="Publish version 4.2?"
        description="312 tests pass. 6 packages will be public."
        approveLabel="Publish"
        result={(status) => (status === "approved" ? "Approved" : "Not published")}
        resultDescription="Version 4.2, 6 packages"
        onApprove={approve}
        onReject={() => publish.set("failed")}
      />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ReleasePlan />
    </div>
  );
}
