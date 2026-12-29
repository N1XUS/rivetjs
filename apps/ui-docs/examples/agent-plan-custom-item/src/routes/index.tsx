import { Icon } from "@rivetjs/kit/icon";
import { AgentPlan } from "@rivetjs/ui/agent-plan";
import type { AgentPlanStep } from "@rivetjs/ui/agent-plan";
import { Chip } from "@rivetjs/ui/chip";
import { FileText, Globe, PenLine } from "lucide";

export const head = { title: "AgentPlan: Custom item" };

// #region demo
const TOOLS = { search: Globe, read: FileText, write: PenLine };

const PLAN: AgentPlanStep[] = [
  { id: "search", title: "Search for prices", status: "done", detail: "14 pages" },
  { id: "read", title: "Read the reports", status: "running", detail: "3 of 5 files", progress: 0.6 },
  { id: "write", title: "Write the summary", status: "pending", detail: "One page" },
];

function ResearchPlan() {
  return (
    <AgentPlan.Root id="research" class="max-w-sm" title="Compare heat pumps" steps={PLAN}>
      <AgentPlan.Header />
      <AgentPlan.Progress />
      <AgentPlan.Content>
        <AgentPlan.List>
          {(step) => (
            <AgentPlan.Item
              step={step()}
              marker={({ status, defaultChildren }) =>
                status() === "done" ? defaultChildren() : <Icon icon={TOOLS[step().id as keyof typeof TOOLS]} size={18} />
              }
              action={step().status === "running" && <Chip size="sm">4 min</Chip>}
            />
          )}
        </AgentPlan.List>
      </AgentPlan.Content>
    </AgentPlan.Root>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ResearchPlan />
    </div>
  );
}
