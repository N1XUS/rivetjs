import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { ChatMessageActions } from "@rivetjs/ui/chat-message-actions";
import { ARRIVAL, REMINDER, TRAIN } from "../voices.ts";
import type { Voice } from "../voices.ts";

export const head = { title: "ChatMessage: Voice messages" };

// #region demo
const ANSWER = "The 08:02 arrives at 11:14. Shall I keep a window seat?";

/** The recording, and under it what was said: not everybody can listen. */
function VoiceBubble(props: { id: string; label: string; voice: Voice; text: string; isMine?: boolean }) {
  return (
    <ChatMessage.Bubble id={props.id} class={`w-80 gap-0 p-0 ${props.isMine ? "bg-accent text-accent-foreground" : ""}`}>
      <AudioPlayer
        aria-label={props.label}
        variant="compact"
        waveformSpacing="tight"
        color={props.isMine ? "current" : "accent"}
        class="bg-transparent shadow-none"
        src={props.voice.src}
        preload="none"
        duration={props.voice.duration}
        peaks={props.voice.peaks}
      />
      <p class="px-4 pb-3">{props.text}</p>
    </ChatMessage.Bubble>
  );
}

export function VoiceChat() {
  return (
    <div class="flex w-full max-w-lg flex-col gap-4">
      <ChatMessage.User>
        <VoiceBubble isMine id="question" label="Your question" voice={TRAIN} text="Which train gets me to Porto before noon?" />
      </ChatMessage.User>
      <ChatMessage.Assistant>
        <ChatMessage.Avatar fallback="AI" />
        <ChatMessage.Body>
          <VoiceBubble id="answer" label="Answer" voice={ARRIVAL} text={ANSWER} />
          <ChatMessage.Actions>
            <ChatMessageActions>
              <ChatMessageActions.Copy text={ANSWER} />
            </ChatMessageActions>
          </ChatMessage.Actions>
        </ChatMessage.Body>
      </ChatMessage.Assistant>
      <ChatMessage.User>
        <VoiceBubble isMine id="reply" label="Your reply" voice={REMINDER} text="Yes, and remind me an hour before." />
      </ChatMessage.User>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <VoiceChat />
    </div>
  );
}
