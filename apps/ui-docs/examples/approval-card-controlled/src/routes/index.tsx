import { signal } from "@rivetjs/reactivity";
import { ApprovalCard } from "@rivetjs/ui/approval-card";
import type { ApprovalStatus } from "@rivetjs/ui/approval-card";
import { Button } from "@rivetjs/ui/button";
import { Mail } from "lucide";

export const head = { title: "ApprovalCard: Controlled" };

// #region demo
function MailApproval() {
  const status = signal<ApprovalStatus>("pending");
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <ApprovalCard
        id="mail"
        icon={Mail}
        title="Send 38 reminders?"
        description="To everyone with an open invoice."
        approveLabel="Send"
        result={(status) => (status === "approved" ? "38 reminders sent" : "Nothing sent")}
        resultDescription="Open invoices, November"
        status={status}
        onApprove={() => {}}
        onReject={() => {}}
      />
      <Button id="mail-again" variant="secondary" isDisabled={status() === "pending"} onPress={() => status.set("pending")}>
        Ask again
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <MailApproval />
    </div>
  );
}
