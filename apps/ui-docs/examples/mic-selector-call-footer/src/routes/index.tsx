import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { MicSelector } from "@rivetjs/ui/mic-selector";
import { PhoneOff } from "lucide";

export const head = { title: "MicSelector: Call Controls" };

// #region demo
const demoVoice = simulateVoice({ seed: 3 });
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

function Call() {
  const muted = signal(false);
  return (
    <div class="flex w-full max-w-md flex-col gap-3 self-end">
      <p id="me" role="status" class="text-center text-sm text-muted">
        Demo call with Mara. {muted() ? "Muted" : "Your microphone is on"}
      </p>
      <div class="flex items-center justify-center gap-3">
        <MicSelector id="mic" isMuted={muted} devices={DEVICES} voice={demoVoice}>
          <MicSelector.MuteButton />
          <MicSelector.Trigger aria-label="Choose a microphone" />
          <MicSelector.Popover placement="top start" />
        </MicSelector>
        <Button isIconOnly variant="danger" aria-label="Leave the call">
          <Icon icon={PhoneOff} size={16} />
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Call />
    </div>
  );
}
