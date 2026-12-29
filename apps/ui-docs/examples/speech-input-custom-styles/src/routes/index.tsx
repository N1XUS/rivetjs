import { simulateVoice } from "@rivetjs/cdk/voice";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Tailwind CSS" };

// #region demo
// The demo voice drives the level; `null` in place of a stream means nothing is recorded.
const demoVoice = simulateVoice({ pace: 1.5 });
const noStream = () => Promise.resolve(null);
const transcribe = async () => {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return "Send the invoice to Mara";
};

export function CustomStyles() {
  return (
    <SpeechInput id="dictation" class="rounded-lg" voice={demoVoice} getStream={noStream} onTranscribe={transcribe}>
      <SpeechInput.Bar class="rounded-lg bg-accent-soft">
        <SpeechInput.Trigger class="rounded-md" />
        <SpeechInput.CancelButton class="rounded-md" />
        <SpeechInput.Label class="font-medium" />
        <SpeechInput.Waveform />
        <SpeechInput.Timer class="font-mono" />
        <SpeechInput.RetryButton class="rounded-md" />
        <SpeechInput.ConfirmButton class="rounded-md" />
      </SpeechInput.Bar>
    </SpeechInput>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
