import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { CodeBlock } from "@rivetjs/ui/code-block";

export const head = { title: "ApprovalCard: Usage" };

// #region demo
const COMMAND = "npm run db:migrate -- --env production";

/** Stands in for the request that starts the command. */
const start = () => new Promise((resolve) => setTimeout(resolve, 1200));

function CommandApproval() {
  return (
    <ApprovalCard
      id="approval"
      class="max-w-md"
      title="Run this command?"
      description="It changes the production database."
      result={(status) => (status === "approved" ? "Approved. The migration is running." : "Rejected. Nothing was run.")}
      onApprove={start}
      onReject={() => {}}
    >
      <CodeBlock>
        <CodeBlock.Code code={COMMAND} language="bash" />
      </CodeBlock>
    </ApprovalCard>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CommandApproval />
    </div>
  );
}
