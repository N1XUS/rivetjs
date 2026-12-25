import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { ARRIVAL, TRAIN } from "../voices.ts";

export const head = { title: "AudioPlayer: Voice messages" };

// #region demo
export function VoiceMessages() {
  return (
    <div class="flex w-full max-w-lg flex-col gap-4">
      <ChatMessage.User>
        <ChatMessage.Bubble class="w-96 max-w-full p-0">
          <AudioPlayer
            id="first"
            aria-label="Your voice message"
            variant="compact"
            class="bg-transparent shadow-none"
            src={TRAIN.src}
            preload="none"
            duration={TRAIN.duration}
            peaks={TRAIN.peaks}
          />
        </ChatMessage.Bubble>
      </ChatMessage.User>
      <ChatMessage.Assistant>
        <ChatMessage.Avatar fallback="TK" />
        <ChatMessage.Body>
          <ChatMessage.Content>Hands full, so I recorded it.</ChatMessage.Content>
          <ChatMessage.Bubble class="w-96 max-w-full p-0">
            <AudioPlayer
              id="second"
              aria-label="Voice message from Tom"
              variant="compact"
              class="bg-transparent shadow-none"
              src={ARRIVAL.src}
              preload="none"
              duration={ARRIVAL.duration}
              peaks={ARRIVAL.peaks}
            />
          </ChatMessage.Bubble>
        </ChatMessage.Body>
      </ChatMessage.Assistant>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <VoiceMessages />
    </div>
  );
}
