import { signal } from "@rivetjs/reactivity";
import { ChatMessageActions } from "@rivetjs/ui/chat-message-actions";
import type { ChatMessageFeedbackValue } from "@rivetjs/ui/chat-message-actions";

export const head = { title: "ChatMessageActions: Did it help" };

// #region demo
const SAID = { up: "Marked as helpful", down: "Marked as not helpful" };

function Helpful() {
  const value = signal<ChatMessageFeedbackValue>(null);
  return (
    <div class="flex flex-col items-center gap-3">
      <ChatMessageActions id="row">
        <ChatMessageActions.Feedback value={value} />
      </ChatMessageActions>
      <p id="said" class="text-sm text-muted">
        {(() => {
          const said = value();
          return said ? SAID[said] : "No answer yet";
        })()}
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Helpful />
    </div>
  );
}
