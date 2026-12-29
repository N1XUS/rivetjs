import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Calendar } from "@rivetjs/ui/calendar";

export const head = { title: "Calendar: Years from outside" };

// #region demo
export function OpenYears() {
  const isOpen = signal(false);
  return (
    <div class="flex flex-col items-start gap-4">
      <Calendar aria-label="Date of birth" defaultFocusedValue="1994-05-01" isYearPickerOpen={isOpen}>
        <Calendar.Header>
          <Calendar.Heading />
          <Calendar.NavButton slot="previous" />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid>
          <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
          <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
        </Calendar.Grid>
        <Calendar.YearPickerGrid>
          <Calendar.YearPickerGridBody>{({ year }) => <Calendar.YearPickerCell year={year} />}</Calendar.YearPickerGridBody>
        </Calendar.YearPickerGrid>
      </Calendar>
      <Button size="sm" variant="secondary" onPress={() => isOpen.set(!isOpen())}>
        {isOpen() ? "Back to the days" : "Choose a year"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <OpenYears />
    </div>
  );
}
