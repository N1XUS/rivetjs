import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";
import { Copy } from "lucide";

export const head = { title: "SwipeReply: Custom Bar and Buttons" };

// #region demo
const TEXT = "Two hundred grams of rye, one egg, salt, and an hour in the fridge.";

export function CustomBar() {
  const status = signal("Nothing done yet");
  const copy = async () => {
    status.set("Copied");
    await navigator.clipboard?.writeText(TEXT).catch(() => status.set("Copying is not allowed here"));
  };
  return (
    <div id="recipe" class="grid w-full max-w-sm gap-6">
      <ChatMessage.Assistant>
        <SwipeReply
          onReply={() => status.set("Answering")}
          renderActions={() => (
            <SwipeReply.Actions>
              <SwipeReply.ReplyButton />
              <SwipeReply.Action aria-label="Copy" onClick={copy}>
                <Icon icon={Copy} />
              </SwipeReply.Action>
              <SwipeReply.ReactButton />
            </SwipeReply.Actions>
          )}
          renderBar={() => (
            <SwipeReply.Bar>
              <SwipeReply.Reactions />
              <span aria-hidden="true" class="mx-1 my-2.5 w-px bg-border" />
              <SwipeReply.More aria-label="Save the message" class="w-auto px-4 text-sm font-medium" onClick={() => status.set("Saved")}>
                Save
              </SwipeReply.More>
            </SwipeReply.Bar>
          )}
        >
          <ChatMessage.Bubble>{TEXT}</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <p id="kept" role="status" class="text-sm text-muted">
        {status()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomBar />
    </div>
  );
}
