import { simulateVoice } from "@rivetjs/cdk/voice";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: When It Does Not Work" };

// #region demo
const demoVoice = simulateVoice({ pace: 1.5 });

// No microphone is opened anywhere on this page.
const noMicrophone = () => Promise.resolve(null);

function Problems() {
  let tries = 0;
  // Fails once, so you can press "Try again".
  const transcribe = async () => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (++tries % 2) throw new Error("The transcriber did not answer");
    return "It worked the second time";
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <SpeechInput id="denied" status="denied" getStream={noMicrophone} onTranscribe={transcribe} />
      <SpeechInput id="quiet" status="no-speech" getStream={noMicrophone} onTranscribe={transcribe} />
      <SpeechInput id="broken" status="unavailable" getStream={noMicrophone} onTranscribe={transcribe} />
      <p class="mt-3 text-sm text-muted">Demo voice. The first transcription fails on purpose.</p>
      <SpeechInput id="dictation" voice={demoVoice} getStream={noMicrophone} onTranscribe={transcribe} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Problems />
    </div>
  );
}
