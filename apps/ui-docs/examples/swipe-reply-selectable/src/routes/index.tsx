import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SwipeReply: Text Selection" };

// #region demo
export function Selectable() {
  const isAnswering = signal(false);
  return (
    <div class="grid w-full max-w-sm gap-6">
      <ChatMessage.Assistant>
        <SwipeReply isSelectable onReply={() => isAnswering.set(true)}>
          <ChatMessage.Bubble>The workshop is at Lindenstraat 48, second yard, ring twice.</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <p id="answered" class="text-sm text-muted">
        {isAnswering() ? "Answering this message" : "Mark the address, or point at the message"}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Selectable />
    </div>
  );
}
