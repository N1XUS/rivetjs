import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SwipeReply: Disabled" };

// #region demo
export function Disabled() {
  return (
    <div id="closed" class="grid w-full max-w-sm justify-items-start gap-6">
      <ChatMessage.Assistant>
        <SwipeReply isDisabled defaultReaction="thumbs-up" onReply={() => {}}>
          <ChatMessage.Bubble>Your parcel is with the neighbours at number 12.</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <p class="w-full text-center text-sm text-muted">This conversation was closed on Tuesday.</p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Disabled />
    </div>
  );
}
