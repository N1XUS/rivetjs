import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { simulateVoice } from "@rivetjs/cdk/voice";
import { MicSelector } from "@rivetjs/ui/mic-selector";

export const head = { title: "MicSelector: Variants" };

// #region demo
const demoVoice = simulateVoice({ seed: 1 });
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

function Variants() {
  return (
    <div class="flex w-full max-w-xs flex-col items-start gap-4 self-start">
      <MicSelector id="split" variant="split" devices={DEVICES} voice={demoVoice} />
      <MicSelector id="select" variant="select" defaultDeviceId="airpods" devices={DEVICES} voice={demoVoice} />
      <MicSelector id="icon" variant="icon" devices={DEVICES} voice={demoVoice} />
      <p class="text-sm text-muted">Demo devices and a demo voice</p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Variants />
    </div>
  );
}
