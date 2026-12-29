import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Kbd } from "@rivetjs/ui/kbd";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Shortcut and Events" };

// #region demo
// The demo voice drives the level; `null` in place of a stream means nothing is recorded.
const demoVoice = simulateVoice({ pace: 1.5 });
const noStream = () => Promise.resolve(null);
const transcribe = async () => {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return "Call the garage back";
};

export function Events() {
  const last = signal("Nothing yet");
  return (
    <div class="grid w-full max-w-sm gap-4">
      <SpeechInput
        id="dictation"
        shortcut="alt+d"
        voice={demoVoice}
        getStream={noStream}
        onTranscribe={transcribe}
        onStatusChange={(status) => last.set(`Now ${status}`)}
        onCancel={() => last.set("Thrown away")}
        onError={(error) => last.set(`Did not work: ${String(error)}`)}
      />
      <p class="text-sm text-muted">
        <Kbd>Alt</Kbd> <Kbd>D</Kbd> <output id="log">{last()}</output>
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Events />
    </div>
  );
}
