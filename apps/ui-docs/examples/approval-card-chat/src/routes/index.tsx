import { signal } from "@rivetjs/reactivity";
import { ApprovalCard } from "@rivetjs/ui/approval-card";
import type { ApprovalStatus } from "@rivetjs/ui/approval-card";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { DescriptionList } from "@rivetjs/ui/description-list";
import { Mail } from "lucide";

export const head = { title: "ApprovalCard: In a chat" };

// #region demo
const REPLY: Partial<Record<ApprovalStatus, string>> = {
  approved: "Done. I sent 38 reminders and will tell you when someone pays.",
  rejected: "All right, I did not send anything.",
};

function InvoiceChat() {
  const status = signal<ApprovalStatus>("pending");
  return (
    <ChatConversation class="h-[30rem] w-full max-w-lg">
      <ChatConversation.Content>
        <ChatMessage.User>
          <ChatMessage.Bubble>Remind everyone with an unpaid invoice.</ChatMessage.Bubble>
        </ChatMessage.User>
        <ChatMessage.Assistant>
          <ChatMessage.Body>
            <ChatMessage.Content>I found 38 unpaid invoices from November. Shall I send the emails?</ChatMessage.Content>
          </ChatMessage.Body>
        </ChatMessage.Assistant>
        <ApprovalCard
          id="invoices"
          icon={Mail}
          title="Send 38 emails"
          approveLabel="Send"
          labels={{ reject: "Do not send", approved: "Sent", rejected: "Not sent" }}
          result={(status) => (status === "approved" ? "38 emails sent" : "No emails sent")}
          resultDescription="Your November invoice"
          status={status()}
          onApprove={() => status.set("approved")}
          onReject={() => status.set("rejected")}
        >
          <DescriptionList>
            <DescriptionList.Item>
              <DescriptionList.Term>Subject</DescriptionList.Term>
              <DescriptionList.Details>Your November invoice</DescriptionList.Details>
            </DescriptionList.Item>
            <DescriptionList.Item>
              <DescriptionList.Term>Open amount</DescriptionList.Term>
              <DescriptionList.Details>$12,460</DescriptionList.Details>
            </DescriptionList.Item>
          </DescriptionList>
        </ApprovalCard>
        {REPLY[status()] && (
          <ChatMessage.Assistant>
            <ChatMessage.Body>
              <ChatMessage.Content id="chat-reply">{REPLY[status()]}</ChatMessage.Content>
            </ChatMessage.Body>
          </ChatMessage.Assistant>
        )}
      </ChatConversation.Content>
    </ChatConversation>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <InvoiceChat />
    </div>
  );
}
