import { signal } from "@rivetjs/reactivity";
import { ActivityGrid } from "@rivetjs/ui/activity-grid";

export const head = { title: "ActivityGrid: Day Details" };

// #region demo
/** Made-up data: runs in kilometres, a rest day after each long one. */
const RUNS = Array.from({ length: 120 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 2, 1 + i)).toISOString().slice(0, 10),
  count: i % 3 === 2 || i % 7 === 0 ? 0 : 4 + ((i * 5) % 13),
}));

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export function Runs() {
  const selected = signal(RUNS[100]!);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <ActivityGrid
        aria-label="Kilometres per day"
        data={RUNS}
        from="2026-03-01"
        to="2026-06-30"
        selectedDate={selected().date}
        onDayPress={(pressed) => selected.set(pressed)}
      />
      <p id="run" class="text-sm" role="status">
        <span class="font-medium">{day.format(new Date(selected().date))}</span>
        <span class="text-muted">: {selected().count === 0 ? "a day of rest" : `${selected().count} km`}</span>
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Runs />
    </div>
  );
}
