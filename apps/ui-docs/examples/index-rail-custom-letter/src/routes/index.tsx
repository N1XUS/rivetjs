import { Icon } from "@rivetjs/kit/icon";
import { For } from "@rivetjs/runtime/dom";
import { IndexRail } from "@rivetjs/ui/index-rail";
import { Star } from "lucide";

export const head = { title: "IndexRail: Custom Letter" };

// #region demo
const SECTIONS = [
  { value: "favourites", name: "Favourites", plants: ["Lavender", "Thyme"] },
  { value: "A", name: "A", plants: ["Aloe", "Arum"] },
  { value: "B", name: "B", plants: ["Basil", "Begonia", "Borage"] },
  { value: "C", name: "C", plants: ["Chives", "Cress"] },
  { value: "D", name: "D", plants: ["Dahlia", "Dill"] },
  { value: "F", name: "F", plants: ["Fennel", "Fern"] },
  { value: "L", name: "L", plants: ["Lavender", "Lovage"] },
  { value: "T", name: "T", plants: ["Tansy", "Thyme"] },
];

export function Garden() {
  return (
    <div class="relative w-full max-w-sm overflow-hidden rounded-2xl bg-surface shadow-surface">
      <div id="garden" class="h-72 overflow-y-auto pe-11" tabIndex={0} role="region" aria-label="Plants">
        <For each={SECTIONS} by={(section) => section.value}>
          {(section) => (
            <section data-index-section={section().value} aria-label={section().name} class="px-4 pt-3 outline-none">
              <h2 class="text-xs font-medium text-muted">{section().name}</h2>
              <For each={section().plants} by={(plant) => plant}>
                {(plant) => <p class="py-2 text-sm">{plant()}</p>}
              </For>
            </section>
          )}
        </For>
      </div>
      <IndexRail target="garden" sections={SECTIONS}>
        {(section) => (section().value === "favourites" ? <Icon icon={Star} size={14} class="fill-current" /> : section().value)}
      </IndexRail>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Garden />
    </div>
  );
}
