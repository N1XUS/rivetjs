import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Basic" };

// #region demo
// The demo voice drives the level; `null` in place of a stream means nothing is recorded.
const demoVoice = simulateVoice({ pace: 1.5 });
const noStream = () => Promise.resolve(null);

// Send `audio` to your transcriber and pass `signal` to `fetch`. This one waits and returns a sample.
const transcribe = async () => {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  return "Remind me to call the dentist tomorrow at nine";
};

function Dictation() {
  const usesMicrophone = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <SpeechInput
        id="dictation"
        getStream={usesMicrophone() ? undefined : noStream}
        voice={usesMicrophone() ? undefined : demoVoice}
        onTranscribe={transcribe}
      />
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p id="source" class="text-sm text-muted">
          {usesMicrophone() ? "Your microphone, sample text" : "Demo voice, sample text"}
        </p>
        <Button id="switch" size="sm" variant="secondary" onPress={() => usesMicrophone.set(!usesMicrophone())}>
          {usesMicrophone() ? "Use the demo voice" : "Use my microphone"}
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Dictation />
    </div>
  );
}
