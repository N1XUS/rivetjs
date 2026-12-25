import { signal } from "@rivetjs/reactivity";
import { Calendar } from "@rivetjs/ui/calendar";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "Calendar: Motion" };

// #region demo
export function Motion() {
  const isAnimated = signal(true);
  const isSwipeable = signal(true);
  return (
    <div class="flex flex-col gap-4">
      <Calendar aria-label="Event date" defaultValue="2026-10-14" isAnimated={isAnimated()} isSwipeable={isSwipeable()}>
        <Calendar.Header>
          <Calendar.Heading />
          <Calendar.NavButton slot="previous" />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid>
          <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
          <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
        </Calendar.Grid>
      </Calendar>
      <Switch isSelected={isAnimated}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Animated
        </Switch.Content>
      </Switch>
      <Switch isDisabled={!isAnimated()} isSelected={isSwipeable}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Swipeable
        </Switch.Content>
      </Switch>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Motion />
    </div>
  );
}
