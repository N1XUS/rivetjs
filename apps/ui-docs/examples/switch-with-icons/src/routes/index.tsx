// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/switch/with-icons.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified: one icon for each state, they turn into each other).
import { Icon } from "@rivetjs/kit/icon";
import { Bell, BellOff, Check, Mic, MicOff, Moon, Power, Sun, Volume2, VolumeX } from "lucide";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "Switch: With Icons" };

// #region demo
export function WithIcons() {
  const icons = {
    check: {
      off: Power,
      on: Check,
      color: "[--switch-control-bg-checked:var(--color-green-500)]",
    },
    darkMode: {
      off: Moon,
      on: Sun,
      color: "",
    },
    microphone: {
      off: Mic,
      on: MicOff,
      color: "[--switch-control-bg-checked:var(--color-red-500)]",
    },
    notification: {
      off: BellOff,
      on: Bell,
      color: "[--switch-control-bg-checked:var(--color-purple-500)]",
    },
    volume: {
      off: Volume2,
      on: VolumeX,
      color: "[--switch-control-bg-checked:var(--color-blue-500)]",
    },
  };

  return (
    <div class="flex gap-3">
      {Object.entries(icons).map(([key, value]) => (
        <Switch defaultSelected aria-label={key} size="lg">
          <Switch.Content>
            <Switch.Control class={value.color}>
              <Switch.Thumb>
                <Switch.Icon when="off">
                  <Icon class="size-3 opacity-70" icon={value.off} />
                </Switch.Icon>
                <Switch.Icon when="on">
                  <Icon class="size-3" icon={value.on} />
                </Switch.Icon>
              </Switch.Thumb>
            </Switch.Control>
          </Switch.Content>
        </Switch>
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <WithIcons />
    </div>
  );
}
