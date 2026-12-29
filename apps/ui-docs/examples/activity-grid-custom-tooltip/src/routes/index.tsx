import { Icon } from "@rivetjs/kit/icon";
import { ActivityGrid } from "@rivetjs/ui/activity-grid";
import { Bed, Footprints } from "lucide";

export const head = { title: "ActivityGrid: Custom Tooltip" };

// #region demo
/** Made-up data: runs in kilometres, a rest day after each long one. */
const RUNS = Array.from({ length: 120 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 2, 1 + i)).toISOString().slice(0, 10),
  count: i % 3 === 2 || i % 7 === 0 ? 0 : 4 + ((i * 5) % 13),
}));

const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export function Tooltips() {
  return (
    <ActivityGrid
      class="max-w-sm"
      aria-label="Kilometres per day"
      data={RUNS}
      from="2026-03-01"
      dayLabel={(count, _, iso) => `${day.format(new Date(iso))}: ${count === 0 ? "rest" : `${count} km`}`}
      tooltip={(shown) => (
        <span class="flex items-center gap-2.5 py-0.5">
          <Icon icon={shown().count === 0 ? Bed : Footprints} class="size-4" />
          <span>
            <span class="block font-medium">{shown().count === 0 ? "Rest" : `${shown().count} km`}</span>
            <span class="block text-muted">{day.format(new Date(shown().date))}</span>
          </span>
        </span>
      )}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Tooltips />
    </div>
  );
}
