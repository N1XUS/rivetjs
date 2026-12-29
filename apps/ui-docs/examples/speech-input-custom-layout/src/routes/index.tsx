import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SpeechInput, useSpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Custom Layout" };

// #region demo
// The demo voice drives the level; `null` in place of a stream means nothing is recorded.
const demoVoice = simulateVoice({ pace: 1.5 });
const noStream = () => Promise.resolve(null);
const transcribe = async () => {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return "Water the ferns on Friday";
};

function Start() {
  const speech = useSpeechInput();
  return (
    <Button id="start" size="sm" variant="secondary" isDisabled={speech.status() === "recording"} onPress={() => speech.start()}>
      Dictate a note
    </Button>
  );
}

export function Note() {
  const note = signal("");
  return (
    <SpeechInput id="dictation" class="block w-full max-w-sm" voice={demoVoice} getStream={noStream} onTranscribe={transcribe} onText={note.set}>
      <div class="grid justify-items-start gap-4">
        <p id="note">{note() || "No note yet"}</p>
        <SpeechInput.Bar layout="free" class="w-full">
          <SpeechInput.Label />
          <SpeechInput.Waveform />
          <SpeechInput.Timer />
          <SpeechInput.CancelButton />
          <SpeechInput.ConfirmButton />
          <SpeechInput.Trigger />
        </SpeechInput.Bar>
        <Start />
      </div>
    </SpeechInput>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Note />
    </div>
  );
}
