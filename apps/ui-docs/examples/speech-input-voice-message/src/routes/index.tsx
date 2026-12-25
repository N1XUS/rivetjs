import { getAudioPeaks } from "@rivetjs/cdk/voice";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Voice message" };

// #region demo
interface VoiceMessage {
  src: string;
  duration: number;
  peaks: number[];
}

function VoiceMessages() {
  const sent = signal<VoiceMessage[]>([]);
  let recorded: VoiceMessage | undefined;
  onCleanup(() => sent().forEach((message) => URL.revokeObjectURL(message.src)));
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <div id="messages" role="log" class="flex max-h-64 flex-col gap-3 overflow-y-auto">
        <ChatMessage.Assistant>
          <ChatMessage.Avatar fallback="TK" />
          <ChatMessage.Body>
            <ChatMessage.Bubble>I'm driving, send me a voice message.</ChatMessage.Bubble>
          </ChatMessage.Body>
        </ChatMessage.Assistant>
        <For each={sent} by={(message: VoiceMessage) => message.src}>
          {(message: () => VoiceMessage) => (
            <ChatMessage.User>
              <ChatMessage.Bubble class="w-80 bg-accent p-0 text-accent-foreground">
                <AudioPlayer
                  aria-label="Your voice message"
                  variant="compact"
                  waveformSpacing="tight"
                  color="current"
                  src={message().src}
                  duration={message().duration}
                  peaks={message().peaks}
                />
              </ChatMessage.Bubble>
            </ChatMessage.User>
          )}
        </For>
      </div>
      <SpeechInput
        id="record"
        maxDuration={60_000}
        waveformSpacing="tight"
        labels={{ dictate: "Record a voice message", hint: "Press the mic and say something", cancel: "Discard the recording", transcribing: "Sending…" }}
        onTranscribe={async ({ audio, duration, signal }) => {
          // No transcriber here: the recording is the message.
          const peaks = await getAudioPeaks(audio, 96, signal);
          recorded = { src: URL.createObjectURL(audio), duration, peaks };
          return "Voice message sent";
        }}
        onText={() => sent.set([...sent(), recorded!])}
      />
      <p class="text-center text-sm text-muted">This opens your microphone. The recording stays on this page.</p>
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
