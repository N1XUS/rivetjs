import { ChatMessageActions } from "@rivetjs/ui/chat-message-actions";

export const head = { title: "ChatMessageActions: Custom styles" };

// #region demo
function PillActions() {
  return (
    <ChatMessageActions id="row" class="rounded-full border border-border bg-surface p-1">
      <ChatMessageActions.Copy class="rounded-full" text="Trains to Annecy leave at 8:12 and 10:12." />
      <ChatMessageActions.Feedback class="[&_button]:rounded-full" />
    </ChatMessageActions>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <PillActions />
    </div>
  );
}
