// Rivet-authored TrendChip demo: a change that turns around.
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TrendChip } from "@rivetjs/ui/trend-chip";

export const head = { title: "TrendChip: a change that turns around" };

// #region demo
export function Turns() {
  const isUp = signal(true);
  const trend = () => (isUp() ? "up" : "down");
  return (
    <div class="flex flex-col items-center gap-5">
      <div class="flex flex-wrap items-center justify-center gap-2">
        <TrendChip id="speed" trend={trend()}>
          {isUp() ? 12.4 : 3.1}%
        </TrendChip>
        <TrendChip id="sales" size="lg" trend={trend()}>
          <TrendChip.Prefix>+</TrendChip.Prefix>
          <TrendChip.Value>{isUp() ? "$2,140" : "$860"}</TrendChip.Value>
          <TrendChip.Suffix>today</TrendChip.Suffix>
        </TrendChip>
      </div>
      <Button id="turn" size="sm" variant="tertiary" onPress={() => isUp.set(!isUp())}>
        Turn around
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Turns />
    </div>
  );
}
