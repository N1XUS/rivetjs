import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply, useSwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SwipeReply: Several People" };

// #region demo
/** Anything in the message can use it. */
function React() {
  const message = useSwipeReply();
  return (
    <button id="react" type="button" class="me-auto pt-2 text-sm font-medium text-accent-soft-foreground" onClick={() => message.open()}>
      React
    </button>
  );
}

export function Counts() {
  const others = signal<Record<string, number>>({ heart: 4, party: 2 });
  const mine = signal<string | null>(null);
  const counts = () => {
    const id = mine();
    return id ? { ...others(), [id]: (others()[id] ?? 0) + 1 } : others();
  };
  return (
    <div class="grid w-full max-w-sm justify-items-start gap-10">
      <ChatMessage.Assistant>
        <SwipeReply reaction={mine} renderBadge={() => <SwipeReply.Counts counts={counts()} />}>
          <ChatMessage.Bubble>
            Our boat is back in the water. First trip on Sunday at ten.
            <React />
          </ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <Button id="later" variant="secondary" size="sm" onPress={() => others.set({ ...others(), party: others().party! + 1 })}>
        Somebody reacts
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Counts />
    </div>
  );
}
