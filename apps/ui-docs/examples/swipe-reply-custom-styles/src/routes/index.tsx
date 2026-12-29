import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { Input } from "@rivetjs/ui/input";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SwipeReply: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  const quoted = signal<string | null>(null);
  const text = "Table for four at seven, by the window.";
  return (
    <div class="flex w-full max-w-sm flex-col gap-8 overflow-x-clip p-2">
      <ChatMessage.Assistant>
        <SwipeReply
          defaultReaction="heart"
          onReply={() => quoted.set(text)}
          renderBadge={() => <SwipeReply.Badge class="size-6 [&>[data-reaction-spot]]:size-6 [&>[data-reaction-spot]]:rounded-md [&_svg]:size-3.5" />}
          renderBar={() => (
            <SwipeReply.Bar class="gap-1 rounded-lg border border-border shadow-none">
              <SwipeReply.Reactions>{(each) => <SwipeReply.Reaction reaction={each().id} class="rounded-md" />}</SwipeReply.Reactions>
            </SwipeReply.Bar>
          )}
        >
          <ChatMessage.Bubble class="rounded-lg border border-border bg-transparent">{text}</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <div>
        <SwipeReply.Quote text={quoted()} onDismiss={() => quoted.set(null)}>
          <SwipeReply.QuoteBody class="border-s-2 border-accent ps-3" />
          <SwipeReply.QuoteDismiss class="rounded-md" />
        </SwipeReply.Quote>
        <Input fullWidth placeholder="Message" aria-label="Message" class="rounded-lg" />
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
