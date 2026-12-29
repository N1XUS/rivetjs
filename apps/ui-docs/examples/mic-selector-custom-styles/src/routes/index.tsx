import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { MicSelector } from "@rivetjs/ui/mic-selector";

export const head = { title: "MicSelector: Tailwind CSS" };

// #region demo
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

export function CustomStyles() {
  return (
    <MicSelector id="mic" variant="select" class="max-w-xs" devices={DEVICES}>
      <MicSelector.Trigger class="rounded-md border-2 border-foreground font-medium" />
      <MicSelector.Popover class="rounded-md">
        <MicSelector.List>{(option) => <MicSelector.Item option={option} class="rounded-sm" />}</MicSelector.List>
        <MicSelector.Footer class="border-t-2 border-foreground">
          <MicSelector.LevelMeter />
          <MicSelector.Status />
        </MicSelector.Footer>
      </MicSelector.Popover>
    </MicSelector>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <CustomStyles />
    </div>
  );
}
