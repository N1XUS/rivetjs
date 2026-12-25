import { ActivityGrid } from "@rivetjs/ui/activity-grid";

export const head = { title: "ActivityGrid: Weekdays, colour and language" };

// #region demo
/** Made-up minutes of training. */
const MINUTES = Array.from({ length: 91 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 8, 24 + i)).toISOString().slice(0, 10),
  count: i % 7 === 2 || i % 7 === 5 ? 0 : ((i * 37) % 9) * 10,
}));

function Training() {
  return (
    <ActivityGrid
      class="w-auto"
      style={{ "--activity-grid-color": "var(--success)", "--activity-grid-day-size": "20px" }}
      aria-label="Training pro Tag"
      locale="de-DE"
      showWeekdays
      data={MINUTES}
      from="2026-09-24"
      thresholds={[20, 45, 70]}
      dayLabel={(count, date) => (count ? `${count} Minuten am ${date}` : `Pause am ${date}`)}
    >
      <ActivityGrid.Legend less="Weniger" more="Mehr" />
    </ActivityGrid>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Training />
    </div>
  );
}
