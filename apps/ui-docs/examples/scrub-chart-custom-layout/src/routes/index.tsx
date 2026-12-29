import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { ScrubChart, useScrubChart } from "@rivetjs/ui/scrub-chart";
import { HeartPulse } from "lucide";

export const head = { title: "ScrubChart: Custom layout" };

// #region demo
const PULSE = [54, 52, 50, 49, 48, 48, 50, 53, 58, 66, 71, 68];
const DATA = PULSE.map((value, i) => ({ label: `${String(i * 2).padStart(2, "0")}:00`, value }));

/** The lowest and the highest value of the part that is on show. */
function Spread() {
  const { from, to } = useScrubChart();
  const part = () => DATA.slice(DATA.indexOf(from()!), DATA.indexOf(to()!) + 1).map((point) => point.value);
  return <span id="spread" class="text-sm text-muted tabular-nums">{`from ${Math.min(...part())} to ${Math.max(...part())}`}</span>;
}

export function Pulse() {
  return (
    <Card class="w-full max-w-md">
      <ScrubChart id="pulse" aria-label="Pulse today" color="danger" data={DATA} formatValue={(value) => `${value}`}>
        <ScrubChart.Plot>
          <ScrubChart.Tip />
        </ScrubChart.Plot>
        <ScrubChart.Readout class="flex-row items-center gap-3">
          <Icon class="size-6 text-danger" icon={HeartPulse} />
          <ScrubChart.Value />
          <span class="text-sm text-muted">bpm</span>
          <span class="ms-auto">
            <Spread />
          </span>
        </ScrubChart.Readout>
      </ScrubChart>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Pulse />
    </div>
  );
}
