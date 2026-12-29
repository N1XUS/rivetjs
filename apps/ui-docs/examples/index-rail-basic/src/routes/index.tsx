import { For } from "@rivetjs/runtime/dom";
import { IndexRail } from "@rivetjs/ui/index-rail";

export const head = { title: "IndexRail: Usage" };

// #region demo
const TOWNS = (
  "Aalen,Aarau,Annecy,Bath,Bergen,Bled,Cadiz,Cork,Delft,Dinant,Évora,Faro,Fulda,Ghent,Girona,Hallstatt,Hvar,Imola,Jena,Kotor," +
  "Lucca,Lund,Mdina,Mostar,Namur,Nîmes,Odense,Olomouc,Piran,Porto,Quedlinburg,Ronda,Rovinj,Sibiu,Sintra,Tartu,Trogir,Uppsala,Utrecht," +
  "Vaasa,Visby,Wells,Xanten,York,Zadar,Zug"
).split(",");

const sections = [...new Set(TOWNS.map((town) => town.normalize("NFD")[0]!))].map((letter) => ({
  letter,
  towns: TOWNS.filter((town) => town.normalize("NFD")[0] === letter),
}));

export function Basic() {
  return (
    <div class="relative w-full max-w-sm overflow-hidden rounded-2xl bg-surface shadow-surface">
      <div id="towns" class="h-96 overflow-y-auto pe-11" tabIndex={0} role="region" aria-label="Towns">
        <For each={sections} by={(section) => section.letter}>
          {(section) => (
            <section data-index-section={section().letter} aria-label={section().letter} class="outline-none">
              <h2 class="px-4 pt-4 pb-1 text-xs font-medium text-muted">{section().letter}</h2>
              <ul>
                <For each={section().towns} by={(town) => town}>
                  {(town) => <li class="px-4 py-2 text-sm">{town()}</li>}
                </For>
              </ul>
            </section>
          )}
        </For>
      </div>
      <IndexRail target="towns" sections={sections.map((section) => section.letter)} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basic />
    </div>
  );
}
