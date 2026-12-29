import { AgentPlan } from "@rivetjs/ui/agent-plan";
import type { AgentPlanStep } from "@rivetjs/ui/agent-plan";

export const head = { title: "AgentPlan: Custom styles" };

// #region demo
const PLAN: AgentPlanStep[] = [
  { id: "export", title: "Export the old photos", status: "done", detail: "2,310 photos" },
  { id: "upload", title: "Upload them", status: "running", detail: "840 of 2,310", progress: 0.36 },
  { id: "albums", title: "Rebuild the albums", status: "pending", detail: "26 albums" },
];

function PhotoPlan() {
  return (
    <AgentPlan.Root
      id="move"
      class="max-w-sm bg-transparent shadow-none"
      style={{ "--agent-plan-padding": "6px", "--agent-plan-bar": "8px" }}
      title="Move the photo library"
      steps={PLAN}
      isCollapsible={false}
    >
      <AgentPlan.Header class="text-base" />
      <AgentPlan.Progress />
      <AgentPlan.Content>
        <AgentPlan.List>{(step) => <AgentPlan.Item class="[--agent-plan-marker:16px]" step={step()} />}</AgentPlan.List>
      </AgentPlan.Content>
    </AgentPlan.Root>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <PhotoPlan />
    </div>
  );
}
