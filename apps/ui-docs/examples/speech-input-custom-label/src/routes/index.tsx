import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { SpeechInput } from "@rivetjs/ui/speech-input";
import { PenLine } from "lucide";

export const head = { title: "SpeechInput: Custom Label and Icon" };

// #region demo
// The demo voice drives the level; `null` in place of a stream means nothing is recorded.
const demoVoice = simulateVoice({ pace: 1.5 });
const noStream = () => Promise.resolve(null);
const transcribe = async () => {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return "Order oat milk and two lemons";
};

const LIMIT = 30;

export function Dictation() {
  return (
    <SpeechInput id="dictation" maxDuration={LIMIT * 1000} voice={demoVoice} getStream={noStream} onTranscribe={transcribe}>
      <SpeechInput.Bar>
        <SpeechInput.Trigger>{(speech) => (speech.status() === "idle" ? <Icon icon={PenLine} /> : speech.defaultChildren())}</SpeechInput.Trigger>
        <SpeechInput.CancelButton />
        <SpeechInput.Label>
          {(speech) => (speech.status() === "recording" ? <>{LIMIT - speech.seconds()} seconds left</> : speech.defaultChildren())}
        </SpeechInput.Label>
        <SpeechInput.Waveform />
        <SpeechInput.ConfirmButton />
      </SpeechInput.Bar>
    </SpeechInput>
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
