import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { MicSelector } from "@rivetjs/ui/mic-selector";

export const head = { title: "MicSelector: Settings" };

// #region demo
const demoVoice = simulateVoice({ seed: 2 });
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

function SoundSettings() {
  const saved = signal("System default");
  return (
    <Card class="w-full max-w-sm self-start">
      <Card.Header>
        <Card.Title>Microphone</Card.Title>
        <Card.Description>Used for calls and dictation. Demo devices and a demo voice.</Card.Description>
      </Card.Header>
      <Card.Content>
        <MicSelector
          id="mic"
          variant="select"
          class="flex-col gap-4"
          devices={DEVICES}
          voice={demoVoice}
          onDeviceChange={(_, device) => saved.set(device?.label ?? "System default")}
        >
          <MicSelector.Trigger variant="tertiary" />
          <MicSelector.LevelMeter />
          <MicSelector.Status />
          <MicSelector.Popover>
            <MicSelector.List />
          </MicSelector.Popover>
        </MicSelector>
      </Card.Content>
      <Card.Footer>
        <p id="saved" role="status" class="text-sm text-muted">
          Saved: {saved()}
        </p>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <SoundSettings />
    </div>
  );
}
