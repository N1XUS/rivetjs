import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { Terminal } from "lucide";

export const head = { title: "ApprovalCard: Three answers" };

// #region demo
function ThreeAnswers() {
  return (
    <ApprovalCard
      id="deploy"
      class="max-w-sm"
      icon={Terminal}
      title="Run this on production?"
      description="It changes the live database."
      result={(status, detail) => (status !== "approved" ? "Not allowed" : detail === "always" ? "Always allowed" : "Allowed once")}
      resultDescription={(_, detail) => (detail === "always" ? "db:migrate, any time" : "db:migrate")}
      onApprove={(detail) => console.log(detail ?? "once")}
      onReject={() => {}}
      onUndo={() => {}}
      actions={() => (
        <>
          <ApprovalCard.ApproveButton>Allow once</ApprovalCard.ApproveButton>
          <ApprovalCard.RejectButton variant="secondary" />
          <ApprovalCard.ApproveButton detail="always" variant="secondary">
            Always allow
          </ApprovalCard.ApproveButton>
        </>
      )}
    >
      <ApprovalCard.Command command="npm run db:migrate -- --env production --force" risks={["--env production", "--force"]} />
    </ApprovalCard>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ThreeAnswers />
    </div>
  );
}
