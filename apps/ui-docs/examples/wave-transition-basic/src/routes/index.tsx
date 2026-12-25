import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { WaveTransition } from "@rivetjs/ui/wave-transition";
import { Check, Rocket } from "lucide";

export const head = { title: "WaveTransition: Usage" };

// #region demo
function Facts(props: { rows: [string, string][] }) {
  return (
    <dl class="mt-4 w-full rounded-lg bg-surface-secondary px-3 py-1 text-sm">
      {props.rows.map(([name, value]) => (
        <div class="flex justify-between py-1.5">
          <dt class="text-muted">{name}</dt>
          <dd class="tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReleaseCard() {
  const isReleased = signal(false);
  return (
    <WaveTransition id="release" class="w-60" isActive={isReleased}>
      <WaveTransition.Content>
        <WaveTransition.From class="flex flex-col items-center px-4 pt-6 pb-3 text-center">
          <span class="mb-3 grid size-11 place-items-center rounded-full bg-surface-secondary">
            <Icon icon={Rocket} size={20} aria-hidden="true" />
          </span>
          <p class="text-sm text-muted">Ready to release</p>
          <h2 class="text-2xl font-medium tracking-tight">Version 4.2</h2>
          <Facts
            rows={[
              ["Changes", "18"],
              ["Servers", "6"],
              ["Takes", "2 min"],
            ]}
          />
        </WaveTransition.From>
        <WaveTransition.To class="flex flex-col items-center px-4 pt-6 pb-3 text-center">
          <span class="mb-3 grid size-11 place-items-center rounded-full bg-success-strong text-success-strong-foreground">
            <Icon icon={Check} size={20} aria-hidden="true" />
          </span>
          <p class="text-sm text-muted">Released</p>
          <h2 class="text-2xl font-medium tracking-tight">Version 4.2</h2>
          <Facts
            rows={[
              ["Changes", "18"],
              ["Servers", "6 of 6"],
              ["Finished", "Just now"],
            ]}
          />
        </WaveTransition.To>
      </WaveTransition.Content>
      <WaveTransition.Trigger id="release-button">{isReleased() ? "Start over" : "Release"}</WaveTransition.Trigger>
    </WaveTransition>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ReleaseCard />
    </div>
  );
}
