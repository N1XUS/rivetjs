import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { Input } from "@rivetjs/ui/input";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

import dune from "../assets/cover-dune.jpg?image";

export const head = { title: "SwipeReply: Custom Quote" };

// #region demo
export function CustomQuote() {
  const isAnswering = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col gap-6 overflow-x-clip px-2">
      <ChatMessage.Assistant>
        <SwipeReply onReply={() => isAnswering.set(true)}>
          <img src={dune.src} alt="Dunes in the evening" draggable={false} class="h-48 w-64 rounded-2xl object-cover" />
        </SwipeReply>
      </ChatMessage.Assistant>
      <div>
        <SwipeReply.Quote isOpen={isAnswering()} onDismiss={() => isAnswering.set(false)}>
          <SwipeReply.QuoteIcon />
          <img src={dune.src} alt="" class="size-8 rounded-lg object-cover" />
          <SwipeReply.QuoteBody>
            <SwipeReply.QuoteAuthor>Noor</SwipeReply.QuoteAuthor>
            <SwipeReply.QuoteText>Photo, 18:42</SwipeReply.QuoteText>
          </SwipeReply.QuoteBody>
          <SwipeReply.QuoteDismiss />
        </SwipeReply.Quote>
        <Input fullWidth placeholder="Message" aria-label="Message" />
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomQuote />
    </div>
  );
}
