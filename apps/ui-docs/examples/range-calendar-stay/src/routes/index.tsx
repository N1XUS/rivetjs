import { RangeCalendar } from "@rivetjs/ui/range-calendar";

export const head = { title: "RangeCalendar: Arrival and departure" };

// #region demo
export function Stay() {
  return (
    <RangeCalendar aria-label="Stay" defaultValue={{ start: "2026-10-14", end: "2026-10-15" }} firstDayOfWeek="mon">
      <RangeCalendar.Header>
        <RangeCalendar.Heading />
        <RangeCalendar.NavButton slot="previous" />
        <RangeCalendar.NavButton slot="next" />
      </RangeCalendar.Header>
      <RangeCalendar.Grid>
        <RangeCalendar.GridHeader>{(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
        <RangeCalendar.GridBody>
          {(date) => (
            <RangeCalendar.Cell date={date}>
              {({ formattedDate, isOutsideMonth, isSelected, isSelectionEnd, isSelectionStart }) => {
                const price = `€${88 + ((date.day * 7) % 40)}`;
                const note = () => (isOutsideMonth() ? "" : isSelectionStart() ? "In" : isSelectionEnd() ? "Out" : price);
                return (
                  <span class="flex flex-col items-center leading-none">
                    {formattedDate}
                    <span class={`mt-0.5 text-[11px] font-normal ${isSelected() ? "opacity-90" : "opacity-60"}`}>{note()}</span>
                  </span>
                );
              }}
            </RangeCalendar.Cell>
          )}
        </RangeCalendar.GridBody>
      </RangeCalendar.Grid>
    </RangeCalendar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Stay />
    </div>
  );
}
