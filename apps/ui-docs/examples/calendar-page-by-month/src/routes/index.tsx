import { Calendar } from "@rivetjs/ui/calendar";

export const head = { title: "Calendar: One month at a time" };

// #region demo
export function PageByMonth() {
  return (
    <Calendar
      aria-label="Arrival"
      class="@container-normal w-full max-w-none overflow-x-auto"
      defaultValue="2026-10-14"
      pageBehavior="single"
      selectionAlignment="start"
      visibleDuration={{ months: 2 }}
    >
      <div class="mx-auto flex w-max gap-8">
        <div class="w-64">
          <Calendar.Header>
            <Calendar.NavButton slot="previous" />
            <Calendar.Heading class="flex-none" />
            <div class="size-9" />
          </Calendar.Header>
          <Calendar.Grid>
            <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
            <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
          </Calendar.Grid>
        </div>
        <div class="w-64">
          <Calendar.Header>
            <div class="size-9" />
            <Calendar.Heading class="flex-none" offset={{ months: 1 }} />
            <Calendar.NavButton slot="next" />
          </Calendar.Header>
          <Calendar.Grid offset={{ months: 1 }}>
            <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
            <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
          </Calendar.Grid>
        </div>
      </div>
    </Calendar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <PageByMonth />
    </div>
  );
}
