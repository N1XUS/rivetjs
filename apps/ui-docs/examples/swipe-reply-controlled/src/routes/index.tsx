import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SwipeReply: Controlled" };

// #region demo
export function Controlled() {
  const reaction = signal<string | null>(null);
  const isLiked = () => reaction() === "heart";
  return (
    <div id="photo" class="grid justify-items-center gap-8">
      <ChatMessage.Assistant>
        <SwipeReply reaction={reaction}>
          <ChatMessage.Bubble>We made it to the top before the rain.</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <Button id="like" variant="secondary" aria-pressed={isLiked()} onPress={() => reaction.set(isLiked() ? null : "heart")}>
        {isLiked() ? "Liked" : "Like"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
