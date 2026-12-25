import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Calendar } from "@rivetjs/ui/calendar";

export const head = { title: "Calendar: Week That Opens" };

// #region demo
const events: Record<string, string[]> = {
  "2026-10-12": ["09:30 Dentist"],
  "2026-10-14": ["10:00 Design review", "13:00 Lunch with Mara"],
  "2026-10-16": ["18:45 Train to Ghent"],
  "2026-10-27": ["11:00 Handover"],
};

export function WeekWithEvents() {
  const day = signal<string | null>("2026-10-14");
  return (
    <div class="flex flex-col">
      <Calendar aria-label="Day" defaultExpanded={false} firstDayOfWeek="mon" value={day}>
        <Calendar.Header>
          <Calendar.Heading />
          <Calendar.NavButton slot="previous" />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid>
          <Calendar.GridHeader>{(name) => <Calendar.HeaderCell>{name}</Calendar.HeaderCell>}</Calendar.GridHeader>
          <Calendar.GridBody>
            {(date) => (
              <Calendar.Cell date={date}>
                {({ formattedDate }) => (
                  <>
                    {formattedDate}
                    {events[date.toString()] && <Calendar.CellIndicator />}
                  </>
                )}
              </Calendar.Cell>
            )}
          </Calendar.GridBody>
        </Calendar.Grid>
        <Calendar.ExpandTrigger />
      </Calendar>
      <ul class="flex min-h-20 flex-col gap-2 px-2 pt-3 text-sm">
        <For each={() => events[day() ?? ""] ?? ["Nothing planned"]} by={(event) => event}>
          {(event) => <li>{event}</li>}
        </For>
      </ul>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <WeekWithEvents />
    </div>
  );
}
