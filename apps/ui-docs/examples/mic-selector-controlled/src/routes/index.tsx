import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { MicSelector } from "@rivetjs/ui/mic-selector";

export const head = { title: "MicSelector: Controlled" };

// #region demo
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

export function Controlled() {
  const device = signal<string | null>(null);
  const isOpen = signal(false);
  const last = signal("Starts muted");
  return (
    <div class="grid w-full max-w-sm justify-items-start gap-4">
      <div class="flex flex-wrap gap-3">
        <Button id="pick" size="sm" variant="secondary" onPress={() => device.set("yeti")}>
          Use the Yeti
        </Button>
        <Button size="sm" variant="secondary" onPress={() => isOpen.set(true)}>
          Show the list
        </Button>
      </div>
      <p id="log" class="text-sm text-muted">
        {last()}
      </p>
      <MicSelector
        id="mic"
        devices={DEVICES}
        deviceId={device}
        defaultMuted
        isOpen={isOpen}
        onDeviceChange={(id, picked) => last.set(`Picked ${picked?.label ?? id ?? "the default"}`)}
        onMuteChange={(isMuted) => last.set(isMuted ? "Sound off" : "Sound on")}
        onOpenChange={(open) => last.set(open ? "List open" : "List closed")}
      />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Controlled />
    </div>
  );
}
