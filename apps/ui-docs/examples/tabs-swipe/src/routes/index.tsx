// Tabs with contents of different heights: press a tab, pull the mark, swipe the content.
import { For } from "@rivetjs/runtime/dom";
import { Tabs } from "@rivetjs/ui/tabs";

export const head = { title: "Tabs: Swipe" };

// #region demo
interface Stop {
  time: string;
  name: string;
  detail: string;
}

const days: { id: string; label: string; stops: Stop[] }[] = [
  {
    id: "fri",
    label: "Friday",
    stops: [
      { time: "14:10", name: "Train to Porto", detail: "Coach 4, seats 31 and 32" },
      { time: "17:30", name: "Check in", detail: "Rua das Flores 27" },
      { time: "20:00", name: "Dinner by the river", detail: "Table for two" },
    ],
  },
  {
    id: "sat",
    label: "Saturday",
    stops: [
      { time: "09:30", name: "Bolhão market", detail: "Breakfast there" },
      { time: "11:00", name: "Livraria Lello", detail: "Tickets booked" },
      { time: "13:00", name: "Lunch in Ribeira", detail: "Fish of the day" },
      { time: "15:30", name: "Port cellars", detail: "Across the bridge" },
      { time: "19:00", name: "Sunset at the pier", detail: "Tram 1 goes there" },
    ],
  },
  {
    id: "sun",
    label: "Sunday",
    stops: [
      { time: "10:00", name: "Foz beach", detail: "Bring a jacket" },
      { time: "16:45", name: "Train home", detail: "Campanhã, platform 6" },
    ],
  },
];

export function Trip() {
  return (
    <div class="w-full max-w-sm">
      <Tabs defaultSelectedKey="fri">
        <Tabs.List aria-label="Days">
          {days.map((day) => (
            <Tabs.Tab id={day.id}>{day.label}</Tabs.Tab>
          ))}
        </Tabs.List>
        {days.map((day) => (
          <Tabs.Panel id={day.id} class="px-2">
            {() => (
              <ul class="flex flex-col">
                <For each={day.stops} by={(stop) => stop.time}>
                  {(stop) => (
                    <li class="flex gap-4 py-2">
                      <span class="w-10 shrink-0 text-sm/6 text-muted tabular-nums">{stop().time}</span>
                      <span class="flex flex-col">
                        <span class="font-medium">{stop().name}</span>
                        <span class="text-sm text-muted">{stop().detail}</span>
                      </span>
                    </li>
                  )}
                </For>
              </ul>
            )}
          </Tabs.Panel>
        ))}
      </Tabs>
      <p class="mt-4 px-2 text-sm text-muted">Times are local. Tickets are in your mail.</p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6 [:where(&>*)]:max-w-full">
      <Trip />
    </div>
  );
}
