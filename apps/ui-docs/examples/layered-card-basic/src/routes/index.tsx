import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { LayeredCard } from "@rivetjs/ui/layered-card";
import type { LayeredCardPosition } from "@rivetjs/ui/layered-card";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "LayeredCard: Basic" };

// #region demo
const DAYS = [
  ["Fri 12", "Train to Skagen", "Arrive 16:40, keys at the harbour office"],
  ["Sat 13", "Walk to Grenen", "Low tide at 09:15, five kilometres"],
  ["Sun 14", "Skagens Museum", "Two tickets, 11:00"],
  ["Mon 15", "Bikes to Gammel Skagen", "Sunset at 21:52"],
  ["Tue 16", "Sand-covered church", "Open until 17:00"],
  ["Wed 17", "Boat to the seals", "Bring a jacket"],
  ["Thu 18", "Nothing planned", "Rain in the forecast"],
  ["Fri 19", "Train home", "Leaves at 10:20, platform 1"],
];

export function Trip() {
  const position = signal<LayeredCardPosition>("rest");
  return (
    <LayeredCard position={position} class="mx-auto h-dvh w-full max-w-md">
      <LayeredCard.Back class="cursor-pointer text-white" onClick={() => position.set("back")}>
        <img src={tide.src} alt="" class="trip-picture absolute inset-0 size-full object-cover" />
        <LayeredCard.Close />
        <div class="trip-name absolute inset-x-6 bottom-[46cqh]">
          <p class="text-sm font-medium">12 to 19 June</p>
          <p class="text-4xl font-semibold tracking-tight">Skagen</p>
        </div>
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Your days</LayeredCard.Title>
        <ol class="px-6 pb-6">
          <For each={DAYS} by={([day]) => day!}>
            {(day) => (
              <li class="flex gap-4 border-t border-separator py-4 text-sm">
                <span class="w-14 shrink-0 whitespace-nowrap text-muted tabular-nums">{day()[0]}</span>
                <span>
                  <span class="block font-medium">{day()[1]}</span>
                  <span class="block text-muted">{day()[2]}</span>
                </span>
              </li>
            )}
          </For>
        </ol>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
// #endregion

export default function Demo() {
  return <Trip />;
}
