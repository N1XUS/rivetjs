// The mark of a Segment pulled from item to item: it follows the finger, the choice is made on release.
import { signal } from "@rivetjs/reactivity";
import type { Key } from "@rivetjs/cdk/select";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "Segment: Pull" };

// #region demo
const ranges: Record<string, { label: string; visits: number }> = {
  day: { label: "Day", visits: 1284 },
  week: { label: "Week", visits: 9417 },
  month: { label: "Month", visits: 38_260 },
};

export function Visits() {
  const range = signal<Key | null>("day");

  return (
    <div class="flex flex-col items-center gap-4">
      <p class="flex flex-col items-center">
        <span id="segment-pull-total" class="text-3xl font-semibold tabular-nums">
          <AnimatedNumber value={() => ranges[range() as string]!.visits} />
        </span>
        <span class="text-sm text-muted">visits</span>
      </p>
      <Segment aria-label="Range" selectedKey={range}>
        {Object.entries(ranges).map(([id, { label }]) => (
          <Segment.Item id={id}>{label}</Segment.Item>
        ))}
      </Segment>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Visits />
    </div>
  );
}
