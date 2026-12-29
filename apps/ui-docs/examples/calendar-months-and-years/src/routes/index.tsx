import { Calendar } from "@rivetjs/ui/calendar";

export const head = { title: "Calendar: Months and Years" };

// #region demo
export function MonthsAndYears() {
  return (
    <Calendar aria-label="Date of birth" defaultValue="2026-10-14">
      <Calendar.Header>
        <Calendar.ViewTrigger />
        <Calendar.NavButton slot="previous" />
        <Calendar.NavButton slot="next" />
      </Calendar.Header>
      <Calendar.Grid>
        <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
        <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
      </Calendar.Grid>
      <Calendar.MonthGrid />
      <Calendar.YearGrid />
    </Calendar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <MonthsAndYears />
    </div>
  );
}
