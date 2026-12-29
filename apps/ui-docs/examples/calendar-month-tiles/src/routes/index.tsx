import { Calendar } from "@rivetjs/ui/calendar";

export const head = { title: "Calendar: Your Own Months" };

// #region demo
const nights: Record<number, string> = { 6: "€142", 7: "€186", 8: "€190", 9: "€121" };

export function MonthTiles() {
  return (
    <Calendar aria-label="Arrival" defaultValue="2026-10-14" defaultView="months">
      <Calendar.Header>
        <Calendar.ViewTrigger />
        <Calendar.NavButton slot="previous" />
        <Calendar.NavButton slot="next" />
      </Calendar.Header>
      <Calendar.Grid>
        <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
        <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
      </Calendar.Grid>
      <Calendar.MonthGrid format="long">
        {(month) => (
          <Calendar.MonthCell class="flex-col" month={month()}>
            {(tile) => (
              <>
                {tile.defaultChildren()}
                <span class="text-xs font-normal opacity-70">{nights[tile.date().month] ?? "€98"}</span>
              </>
            )}
          </Calendar.MonthCell>
        )}
      </Calendar.MonthGrid>
    </Calendar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <MonthTiles />
    </div>
  );
}
