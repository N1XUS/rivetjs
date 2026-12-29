import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { MicSelector } from "@rivetjs/ui/mic-selector";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: With MicSelector" };

// #region demo
const demoVoice = simulateVoice({ pace: 1.5 });
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

function Notes() {
  const deviceId = signal<string | null>(null);
  return (
    <div class="flex w-full max-w-md flex-col gap-3 self-start">
      <div class="flex items-center gap-2">
        <MicSelector id="mic" variant="icon" deviceId={deviceId} devices={DEVICES} voice={demoVoice} />
        <SpeechInput
          id="dictation"
          deviceId={deviceId()}
          voice={demoVoice}
          getStream={() => Promise.resolve(null)}
          onTranscribe={() => "Buy oat milk and two lemons"}
        />
      </div>
      <p class="text-sm text-muted">
        Demo voice and demo devices. Picked: <output id="picked">{deviceId() ?? "system default"}</output>
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Notes />
    </div>
  );
}
