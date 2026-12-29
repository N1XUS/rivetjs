import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Hold to Talk" };

// #region demo
const demoVoice = simulateVoice({ pace: 1.5 });
const REPLIES = ["On my way, ten minutes", "Start without me", "Can someone save me a seat?"];

function WalkieTalkie() {
  const sent = signal<string[]>([]);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <SpeechInput
        id="dictation"
        mode="hold"
        voice={demoVoice}
        getStream={() => Promise.resolve(null)}
        onTranscribe={() => REPLIES[sent().length % REPLIES.length]!}
        onText={(text) => sent.set([...sent(), text])}
      />
      <p class="text-sm text-muted">
        Demo voice. Messages sent: <output id="count">{sent().length}</output>
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <WalkieTalkie />
    </div>
  );
}
