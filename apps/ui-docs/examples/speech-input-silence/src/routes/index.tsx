import { simulateVoice, type VoiceSource } from "@rivetjs/cdk/voice";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Stop on Silence" };

// #region demo
// A demo voice that talks for two seconds and then says nothing.
const talking = simulateVoice({ seed: 3 });
const quiet = { level: 0, bands: [0, 0, 0, 0, 0] };
let startedAt = 0;
const demoVoice: VoiceSource = () => (performance.now() - startedAt < 2000 ? talking() : quiet);

function Order() {
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <SpeechInput
        id="dictation"
        silenceTimeout={4000}
        voice={demoVoice}
        getStream={() => Promise.resolve(null)}
        onStart={() => {
          startedAt = performance.now();
        }}
        onTranscribe={() => "Two flat whites and a croissant, please"}
      />
      <p class="text-sm text-muted">The demo voice speaks for two seconds, then goes quiet.</p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Order />
    </div>
  );
}
