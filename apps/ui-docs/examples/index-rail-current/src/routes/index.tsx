import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { IndexRail } from "@rivetjs/ui/index-rail";

export const head = { title: "IndexRail: Current Section" };

// #region demo
const PLANTS =
  "Aloe,Arum,Basil,Begonia,Cress,Dahlia,Dill,Fennel,Fern,Garlic,Hazel,Hops,Iris,Lavender,Mint,Nettle,Oregano,Poppy,Rosemary,Sage,Thyme,Yarrow".split(",");
const LETTERS = [...new Set(PLANTS.map((plant) => plant[0]!))];

export function Reading() {
  const current = signal("A");
  return (
    <div class="relative w-full max-w-sm overflow-hidden rounded-2xl bg-surface shadow-surface">
      <p id="shelf-now" class="border-b border-separator px-4 py-3 text-sm">
        Section <span class="font-semibold">{current()}</span>
      </p>
      <div class="relative">
        <div id="reading" class="h-72 overflow-y-auto pe-11" tabIndex={0} role="region" aria-label="Plants">
          <For each={LETTERS} by={(letter) => letter}>
            {(letter) => (
              <section data-index-section={letter()} aria-label={letter()} class="px-4 pt-3 outline-none">
                <h2 class="text-xs font-medium text-muted">{letter()}</h2>
                <For each={PLANTS.filter((plant) => plant[0] === letter())} by={(plant) => plant}>
                  {(plant) => <p class="py-2 text-sm">{plant()}</p>}
                </For>
              </section>
            )}
          </For>
        </div>
        <IndexRail target="reading" sections={LETTERS} current={current} isSilent />
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Reading />
    </div>
  );
}
