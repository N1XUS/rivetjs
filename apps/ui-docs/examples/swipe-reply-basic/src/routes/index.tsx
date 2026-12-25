import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { Input } from "@rivetjs/ui/input";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SwipeReply: Usage" };

// #region demo
export function Basic() {
  const quoted = signal<string | null>(null);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4 overflow-x-clip p-4">
      <ChatMessage.Assistant id="from-ola">
        <SwipeReply onReply={() => quoted.set("The train is at 8:20, platform 4")}>
          <ChatMessage.Bubble>The train is at 8:20, platform 4</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <ChatMessage.User id="from-me">
        <SwipeReply isOwn onReply={() => quoted.set("Perfect. Coffee first?")}>
          <ChatMessage.Bubble class="bg-accent text-accent-foreground">Perfect. Coffee first?</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.User>
      <div id="answer" class="mt-4">
        <SwipeReply.Quote text={quoted()} onDismiss={() => quoted.set(null)} />
        <Input fullWidth placeholder="Message" aria-label="Message" />
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center">
      <Basic />
    </div>
  );
}
