import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { MicSelector } from "@rivetjs/ui/mic-selector";

export const head = { title: "MicSelector: Basic" };

// #region demo
const demoVoice = simulateVoice();
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

function Microphone() {
  const usesOwn = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-4 self-start">
      <MicSelector id="mic" devices={usesOwn() ? undefined : DEVICES} voice={usesOwn() ? undefined : demoVoice} />
      <div class="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" onPress={() => usesOwn.set(!usesOwn())}>
          {usesOwn() ? "Use the demo" : "Use my microphone"}
        </Button>
        <p class="text-sm text-muted">{usesOwn() ? "Open the list and allow the microphone" : "Demo devices and a demo voice"}</p>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Microphone />
    </div>
  );
}
