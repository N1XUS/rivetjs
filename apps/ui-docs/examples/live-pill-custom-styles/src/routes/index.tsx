import { Icon } from "@rivetjs/kit/icon";
import { LivePill } from "@rivetjs/ui/live-pill";
import { Plane } from "lucide";

export const head = { title: "LivePill: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <LivePill
      id="flight"
      aria-label="Your flight"
      defaultScene="small"
      class="[--live-pill-background:var(--color-blue-700)] [--live-pill-foreground:var(--color-white)] [--live-pill-radius:1rem]"
    >
      <LivePill.Part>
        <LivePill.Scene name="small" label="Boarding at 18:40" to="open" pressLabel="Show the gate" class="px-4 font-mono">
          <LivePill.Item name="lead">
            <Icon icon={Plane} size={18} />
          </LivePill.Item>
          <LivePill.Item name="time">18:40</LivePill.Item>
        </LivePill.Scene>
        <LivePill.Scene name="open" label="Gate B12, boarding at 18:40" class="w-72 flex-col items-start p-5 font-mono">
          <LivePill.Item name="lead">
            <Icon icon={Plane} size={28} />
          </LivePill.Item>
          <LivePill.Item name="gate" class="text-3xl font-semibold">
            Gate B12
          </LivePill.Item>
          <LivePill.Item name="time">18:40</LivePill.Item>
          <LivePill.Action name="close" to="small" class="w-full rounded-lg bg-white text-blue-700">
            Got it
          </LivePill.Action>
        </LivePill.Scene>
      </LivePill.Part>
    </LivePill>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <CustomStyles />
    </div>
  );
}
