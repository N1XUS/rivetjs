import { ApprovalCard } from "@rivetjs/ui/approval-card";
import { UserPlus } from "lucide";

export const head = { title: "ApprovalCard: Custom styles" };

// #region demo
function InviteApproval() {
  return (
    <ApprovalCard.Root
      id="invite"
      class="max-w-sm border border-border shadow-none"
      style={{ "--approval-card-radius": "14px" }}
      title="Invite Mara Lind?"
      description="She can read and change every project."
      onApprove={() => {}}
      onReject={() => {}}
    >
      <ApprovalCard.Header>
        <ApprovalCard.Icon icon={UserPlus} class="rounded-full bg-accent-soft text-accent-soft-foreground" />
        <ApprovalCard.Heading />
      </ApprovalCard.Header>
      <ApprovalCard.Body>
        <ApprovalCard.Footer />
      </ApprovalCard.Body>
    </ApprovalCard.Root>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <InviteApproval />
    </div>
  );
}
