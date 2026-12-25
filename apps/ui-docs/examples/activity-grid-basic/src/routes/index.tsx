import { ActivityGrid } from "@rivetjs/ui/activity-grid";

export const head = { title: "ActivityGrid: Usage" };

// #region demo
/** Made-up data: busy weekdays, quiet weekends, a holiday in August. */
const DAYS = Array.from({ length: 365 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 11, 24 + i));
  const isQuiet = day.getUTCDay() % 6 === 0 || day.getUTCMonth() === 7;
  return { date: day.toISOString().slice(0, 10), count: isQuiet ? (i * 31) % 2 : (i * 7919) % 11 };
});

function Commits() {
  return (
    <ActivityGrid
      class="max-w-4xl"
      aria-label="Commits per day"
      data={DAYS}
      dayLabel={(count, date) => `${count === 0 ? "No commits" : count === 1 ? "1 commit" : `${count} commits`} on ${date}`}
    >
      <ActivityGrid.Legend>{DAYS.reduce((sum, day) => sum + day.count, 0).toLocaleString("en-US")} commits in the last year</ActivityGrid.Legend>
    </ActivityGrid>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Commits />
    </div>
  );
}
