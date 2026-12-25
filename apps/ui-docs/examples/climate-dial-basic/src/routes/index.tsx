import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { ClimateDial } from "@rivetjs/ui/climate-dial";

export const head = { title: "ClimateDial: Usage" };

// #region demo
const DAY = [
  { at: 6.5, value: 21, name: "for the morning" },
  { at: 9, value: 19, name: "while you are out" },
  { at: 17, value: 22, name: "for the evening" },
  { at: 23, value: 18, name: "for the night" },
];

export function LivingRoom() {
  const target = signal(22);
  const room = signal(22);
  // A room that is quicker than yours: half a degree a second.
  clientEffect(
    () => {
      const goal = target();
      const timer = setInterval(() => {
        const gap = goal - room();
        if (Math.abs(gap) < 0.05) return clearInterval(timer);
        room.set(Math.round((room() + Math.sign(gap) * 0.1) * 10) / 10);
      }, 200);
      onCleanup(() => clearInterval(timer));
    },
    { when: "interaction" },
  );
  return (
    <ClimateDial
      id="climate"
      class="max-w-sm"
      label="Living room temperature"
      plan={DAY}
      room={room()}
      time={19.6}
      value={target}
      minutesLeft={() => Math.max(5, Math.round((Math.abs(target() - room()) * 14) / 5) * 5)}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LivingRoom />
    </div>
  );
}
