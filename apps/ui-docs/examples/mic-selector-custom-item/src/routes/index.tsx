import type { MicrophoneDevice } from "@rivetjs/cdk/mic-selector";
import { Icon } from "@rivetjs/kit/icon";
import { MicSelector } from "@rivetjs/ui/mic-selector";
import { Podcast } from "lucide";

export const head = { title: "MicSelector: Custom Item" };

// #region demo
const DEVICES: MicrophoneDevice[] = [
  { id: "macbook", label: "MacBook Pro Microphone", kind: "built-in", isDefault: true, groupId: "1" },
  { id: "airpods", label: "AirPods Pro", kind: "headset", isDefault: false, groupId: "2" },
  { id: "yeti", label: "Yeti Nano", kind: "external", isDefault: false, groupId: "3" },
];

export function CustomItem() {
  return (
    <MicSelector id="mic" devices={DEVICES}>
      <MicSelector.MuteButton />
      <MicSelector.Trigger />
      <MicSelector.Popover>
        <MicSelector.List>
          {(option) => (
            <MicSelector.Item option={option} icon={option.id === "yeti" ? <Icon icon={Podcast} size={16} /> : undefined}>
              {(state) => (
                <>
                  {state.defaultChildren()}
                  {state.kind === "headset" ? <span class="ms-auto text-xs text-muted">82 %</span> : null}
                </>
              )}
            </MicSelector.Item>
          )}
        </MicSelector.List>
      </MicSelector.Popover>
    </MicSelector>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <CustomItem />
    </div>
  );
}
