import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { Terminal } from "lucide";

export const head = { title: "ApprovalCard: Usage" };

// #region demo
function CommandApproval() {
  return (
    <ApprovalCard
      id="approval"
      class="max-w-sm"
      icon={Terminal}
      title="Run this on production?"
      description="It changes the live database."
      approveLabel="Allow once"
      result={(status) => (status === "approved" ? "Allowed once" : "Not allowed")}
      resultDescription="db:migrate"
      onApprove={() => {}}
      onReject={() => {}}
      onUndo={() => {}}
    >
      <ApprovalCard.Command command="npm run db:migrate -- --env production --force" risks={["--env production", "--force"]} />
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
