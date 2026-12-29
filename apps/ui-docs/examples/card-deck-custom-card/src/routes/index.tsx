import { signal } from "@rivetjs/reactivity";
import { CardDeck } from "@rivetjs/ui/card-deck";

import dune from "../../../_assets/cover-dune.jpg";
import pine from "../../../_assets/cover-pine.jpg";
import tide from "../../../_assets/cover-tide.jpg";

export const head = { title: "CardDeck: Custom Card" };

// #region demo
const WALKS = [
  { id: "dunes", name: "Dunes at sunrise", time: "Saturday, 6:10", src: dune },
  { id: "tide", name: "Along the tide", time: "Sunday, 18:45", src: tide },
  { id: "pines", name: "Through the pines", time: "Monday, 12:00", src: pine },
];

export function CustomCard() {
  const hint = signal("Which walk is yours?");
  return (
    <CardDeck
      class="max-w-xl"
      items={WALKS}
      textValue={(walk) => walk.name}
      onProgress={(progress) => hint.set(progress < -0.5 ? "Let go: not for me" : progress > 0.5 ? "Let go: I am in" : "Which walk is yours?")}
      renderEmptyState={() => "No more walks."}
      renderActions={() => (
        <CardDeck.Actions aria-label="Decide" class="flex-wrap">
          <p class="w-full text-center text-sm text-muted">{hint()}</p>
          <CardDeck.Action action="left" class="size-auto min-h-11 px-5 font-medium">
            Not for me
          </CardDeck.Action>
          <CardDeck.Action action="right" class="size-auto min-h-11 px-5 font-medium">
            I am in
          </CardDeck.Action>
        </CardDeck.Actions>
      )}
    >
      {(walk, card) => (
        <CardDeck.Card class="aspect-4/5 bg-black text-white">
          <img src={walk().src} alt="" class="size-full object-cover" style={{ filter: "grayscale(clamp(0, -1 * var(--card-deck-progress, 0), 1))" }} />
          <div class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-12 pb-4">
            <h3 class="text-lg font-semibold">{walk().name}</h3>
            <p class={["transition-opacity", card.isTop() ? "opacity-100" : "opacity-0"]}>{walk().time}</p>
          </div>
        </CardDeck.Card>
      )}
    </CardDeck>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center py-6">
      <CustomCard />
    </div>
  );
}
