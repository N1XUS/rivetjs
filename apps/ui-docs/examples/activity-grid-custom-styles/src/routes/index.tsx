import { ActivityGrid } from "@rivetjs/ui/activity-grid";

export const head = { title: "ActivityGrid: Custom Styles" };

// #region demo
/** Made-up data: runs in kilometres, a rest day after each long one. */
const RUNS = Array.from({ length: 120 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 2, 1 + i)).toISOString().slice(0, 10),
  count: i % 3 === 2 || i % 7 === 0 ? 0 : 4 + ((i * 5) % 13),
}));

export function Dots() {
  return (
    <ActivityGrid
      class="max-w-sm [--activity-grid-color:var(--color-emerald-600)] [--activity-grid-day-size:20px] [--activity-grid-day-radius:99px]"
      aria-label="Kilometres per day"
      data={RUNS}
      from="2026-03-01"
      to="2026-06-28"
      tooltip={null}
    >
      <ActivityGrid.Legend less="Rest" more="Far" class="text-emerald-700 dark:text-emerald-400" />
    </ActivityGrid>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Dots />
    </div>
  );
}
