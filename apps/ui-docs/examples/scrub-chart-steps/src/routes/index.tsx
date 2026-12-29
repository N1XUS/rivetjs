import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Card } from "@rivetjs/ui/card";
import { ProgressBar } from "@rivetjs/ui/progress-bar";
import { ScrubChart, type ScrubReading } from "@rivetjs/ui/scrub-chart";

export const head = { title: "ScrubChart: Steps" };

// #region demo
const GOAL = 10_000;
const WEEK = [
  { label: "Monday", value: 7240 },
  { label: "Tuesday", value: 9110 },
  { label: "Wednesday", value: 6380 },
  { label: "Thursday", value: 11_860 },
  { label: "Friday", value: 8020 },
  { label: "Saturday", value: 13_450 },
  { label: "Sunday", value: 9730 },
];

export function Steps() {
  const reading = signal<ScrubReading | null>(null);
  const day = () => WEEK[reading()?.index ?? WEEK.length - 1]!;
  return (
    <Card id="steps" class="w-full max-w-md gap-4">
      <Card.Header class="gap-1">
        <Card.Title id="steps-title" class="text-sm font-medium text-muted">
          Steps on {day().label}
        </Card.Title>
        <span id="steps-value" class="text-4xl font-semibold tracking-tight">
          <AnimatedNumber value={day().value} />
        </span>
      </Card.Header>
      <Card.Content class="gap-4">
        <ProgressBar aria-label="Of the goal" color="success" size="sm" value={Math.min(100, (day().value / GOAL) * 100)}>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        <ScrubChart
          aria-label="Steps this week"
          class="[--scrub-chart-height:140px]"
          color="success"
          curve="linear"
          data={WEEK}
          min={0}
          showReadout={false}
          onScrub={(next) => reading.set(next)}
        />
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Steps />
    </div>
  );
}
