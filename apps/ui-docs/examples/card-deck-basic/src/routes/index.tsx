import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { CardDeck } from "@rivetjs/ui/card-deck";
import { Heart, Undo2, X } from "lucide";
import bloom from "../assets/cover-bloom.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import ember from "../assets/cover-ember.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "CardDeck: Usage" };

// #region demo
const PLANS = [
  { id: "walk", name: "Pine forest walk", src: pine.src },
  { id: "swim", name: "Evening swim", src: tide.src },
  { id: "dunes", name: "Dunes at sunrise", src: dune.src },
  { id: "garden", name: "The peony garden", src: bloom.src },
  { id: "picnic", name: "Picnic at sunset", src: ember.src },
];
const nameOf = (key: string) => PLANS.find((plan) => plan.id === key)!.name;

export function Basic() {
  const status = signal("What shall we do on Saturday?");
  return (
    <div class="flex w-full max-w-xl flex-col gap-4">
      <p id="deck-status" class="text-center text-sm text-muted">
        {status}
      </p>
      <CardDeck
        items={PLANS}
        textValue={(plan) => plan.name}
        onSwipe={(key, direction) => status.set(`${nameOf(key)} ${direction === "right" ? "saved" : "skipped"}`)}
        onUndo={(key) => status.set(`${nameOf(key)} is back`)}
        renderEmptyState={() => <p class="text-sm text-muted">That was all.</p>}
        renderActions={() => (
          <CardDeck.Actions aria-label="Decide">
            <CardDeck.Action action="left" aria-label="Skip">
              <Icon icon={X} />
            </CardDeck.Action>
            <CardDeck.Action action="undo" aria-label="Undo">
              <Icon icon={Undo2} />
            </CardDeck.Action>
            <CardDeck.Action action="right" aria-label="Save">
              <Icon icon={Heart} />
            </CardDeck.Action>
          </CardDeck.Actions>
        )}
      >
        {(plan) => (
          <CardDeck.Card class="aspect-4/5 bg-transparent">
            <img src={plan().src} alt="" class="size-full object-cover" />
            <CardDeck.Mark side="left">
              <Icon icon={X} />
            </CardDeck.Mark>
            <CardDeck.Mark side="right">
              <Icon icon={Heart} />
            </CardDeck.Mark>
            <p class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-12 pb-4 text-lg font-semibold text-white">
              {plan().name}
            </p>
          </CardDeck.Card>
        )}
      </CardDeck>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Basic />
    </div>
  );
}
