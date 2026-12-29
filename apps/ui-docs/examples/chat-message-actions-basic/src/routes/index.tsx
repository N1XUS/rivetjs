import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { ChatMessageActions } from "@rivetjs/ui/chat-message-actions";
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { RotateCcw } from "lucide";

export const head = { title: "ChatMessageActions: Usage" };

// #region demo
const ANSWER = "Ferries to Vis leave Split at 9:00 and 14:30. The crossing takes 2 h 20 min, so take the early one for a day at the beach.";

export function Basic() {
  const text = signal(ANSWER);
  const isRunning = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const again = () => {
    clearTimeout(timer);
    isRunning.set(true);
    text.set("");
    const words = ANSWER.split(/(?<= )/);
    const next = () => {
      text.set(text() + words.splice(0, 3).join(""));
      if (words.length) timer = setTimeout(next, 160);
      else isRunning.set(false);
    };
    timer = setTimeout(next, 300);
  };
  return (
    <ChatMessage.Assistant isStreaming={isRunning()} class="w-80">
      <ChatMessage.Body>
        <StreamingText class="min-h-24" content={text} isStreaming={isRunning} />
        <ChatMessage.Actions>
          <ChatMessageActions>
            <ChatMessageActions.Copy text={ANSWER} />
            <ChatMessageActions.Feedback />
            <ChatMessageActions.Action aria-label="Answer again" onPress={again}>
              <Icon icon={RotateCcw} size={16} />
            </ChatMessageActions.Action>
          </ChatMessageActions>
        </ChatMessage.Actions>
      </ChatMessage.Body>
    </ChatMessage.Assistant>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Basic />
    </div>
  );
}
