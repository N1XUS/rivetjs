import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { Rocket } from "lucide";

export const head = { title: "ApprovalCard: Try again" };

// #region demo
function PublishApproval() {
  let tries = 0;
  const publish = async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (tries++ === 0) throw new Error("offline");
  };
  return (
    <ApprovalCard
      id="publish"
      class="max-w-md"
      icon={Rocket}
      title="Publish version 4.2?"
      description="All 312 tests pass."
      approveLabel="Publish"
      labels={{ error: "The registry did not answer. Nothing was published, you can try again." }}
      result={(status) => (status === "approved" ? "Published" : "Not published")}
      resultDescription="Version 4.2"
      onApprove={publish}
      onReject={() => {}}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <PublishApproval />
    </div>
  );
}
