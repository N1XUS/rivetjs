import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { IndexRail } from "@rivetjs/ui/index-rail";

export const head = { title: "IndexRail: Months of a page" };

// #region demo
const MONTHS = [
  { value: "mar", label: "M", name: "March", walks: { "Lake loop": 9, "Old railway": 14, "Mill road": 6 } },
  { value: "apr", label: "A", name: "April", walks: { "Orchards in bloom": 12, "Two bridges": 17 } },
  { value: "may", label: "M", name: "May", walks: { "Ridge, north side": 21, "Lake loop": 9, "Night walk": 7 } },
  { value: "jun", label: "J", name: "June", walks: { "Coast, day one": 24, "Coast, day two": 27, "Coast, day three": 19 } },
  { value: "jul", label: "J", name: "July", walks: { "High pass": 18, "Hut to hut": 22 } },
  { value: "aug", label: "A", name: "August", walks: { "River to the sea": 31, "Mill road": 6 } },
  { value: "sep", label: "S", name: "September", walks: { Vineyards: 16, "Two bridges": 17, "Lake loop": 9 } },
  { value: "oct", label: "O", name: "October", walks: { "Ridge, south side": 20, "Beech forest": 13 } },
  { value: "nov", label: "N", name: "November", walks: { "Moor in the fog": 15, "Old railway": 14, "Lake loop": 9 } },
];
const sum = (walks: object) => Object.values(walks).reduce((all: number, km: number) => all + km, 0);

export function Months() {
  const month = signal(MONTHS[0]!);
  return (
    <div class="mx-auto max-w-md pe-11">
      <header id="walked" class="sticky top-0 z-1 flex items-baseline justify-between bg-background px-4 py-3">
        <h1 class="text-lg font-semibold">{month().name}</h1>
        <p class="text-sm text-muted">
          <bdi dir="ltr">
            <AnimatedNumber value={sum(month().walks)} /> km
          </bdi>{" "}
          on foot
        </p>
      </header>
      <For each={MONTHS} by={(entry) => entry.value}>
        {(entry) => (
          <section data-index-section={entry().value} aria-label={entry().name} class="px-4 pb-6 outline-none">
            <h2 class="py-2 text-xs font-medium text-muted">{entry().name}</h2>
            <ul class="overflow-hidden rounded-2xl bg-surface shadow-surface">
              <For each={Object.entries(entry().walks)} by={([name]) => name}>
                {(walk) => (
                  <li class="flex justify-between border-b border-separator px-4 py-3 text-sm last:border-0">
                    <span>{walk()[0]}</span>
                    <span dir="ltr" class="text-muted tabular-nums">
                      {walk()[1]} km
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </section>
        )}
      </For>
      <IndexRail class="fixed" aria-label="Months" sections={MONTHS} onSectionChange={(value) => month.set(MONTHS.find((entry) => entry.value === value)!)} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return <Months />;
}
