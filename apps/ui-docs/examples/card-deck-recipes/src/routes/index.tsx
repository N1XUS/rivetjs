import { Icon } from "@rivetjs/kit/icon";
import { computed, signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { CardDeck, type SwipedCard } from "@rivetjs/ui/card-deck";
import { Chip } from "@rivetjs/ui/chip";
import { EmptyState } from "@rivetjs/ui/empty-state";
import { Check, Clock, Flame, Undo2, X } from "lucide";
import avocado from "../assets/avocado.jpg?image";
import cherries from "../assets/cherries.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import mug from "../assets/shop-mug.jpg?image";

export const head = { title: "CardDeck: Plan the week" };

// #region demo
const RECIPES = [
  { id: "toast", name: "Avocado toast", about: "Rye bread, lime, chilli flakes", minutes: 10, energy: 410, src: avocado.src },
  { id: "salad", name: "Orange salad", about: "Blood oranges, mint, yoghurt", minutes: 15, energy: 260, src: oranges.src },
  { id: "cocoa", name: "Cocoa and rusks", about: "Dark chocolate, oat milk", minutes: 8, energy: 340, src: mug.src },
  { id: "porridge", name: "Cherry porridge", about: "Oats, almonds, a spoon of honey", minutes: 12, energy: 380, src: cherries.src },
];

export function Week() {
  const swiped = signal<readonly SwipedCard[]>([]);
  const planned = computed(() =>
    swiped()
      .filter((card) => card.direction === "right")
      .map((card) => RECIPES.find((recipe) => recipe.id === card.key)!),
  );
  return (
    <section class="flex w-full max-w-xl flex-col gap-4">
      <header class="flex min-h-16 flex-col items-center gap-2 px-4">
        <h2 class="text-lg font-semibold">Breakfasts this week</h2>
        <div id="week" class="flex flex-wrap justify-center gap-2">
          <Show when={planned().length === 0}>
            <p class="text-sm text-muted">Nothing planned yet</p>
          </Show>
          <For each={planned()} by={(recipe) => recipe.id}>
            {(recipe) => (
              <Chip color="success" variant="soft">
                {recipe().name}
              </Chip>
            )}
          </For>
        </div>
      </header>
      <CardDeck
        items={RECIPES}
        textValue={(recipe) => recipe.name}
        swiped={swiped}
        renderEmptyState={() => (
          <EmptyState>
            <EmptyState.Header>
              <EmptyState.Title>{planned().length === 1 ? "1 breakfast planned" : `${planned().length} breakfasts planned`}</EmptyState.Title>
              <EmptyState.Description>You have seen every recipe.</EmptyState.Description>
            </EmptyState.Header>
            <EmptyState.Content>
              <Button variant="secondary" onPress={() => swiped.set([])}>
                Start again
              </Button>
            </EmptyState.Content>
          </EmptyState>
        )}
        renderActions={() => (
          <CardDeck.Actions aria-label="Decide">
            <CardDeck.Action action="left" aria-label="Not this week">
              <Icon icon={X} />
            </CardDeck.Action>
            <CardDeck.Action action="undo" aria-label="Undo">
              <Icon icon={Undo2} />
            </CardDeck.Action>
            <CardDeck.Action action="right" aria-label="Plan it">
              <Icon icon={Check} />
            </CardDeck.Action>
          </CardDeck.Actions>
        )}
      >
        {(recipe) => (
          <CardDeck.Card>
            <img src={recipe().src} alt="" class="aspect-square w-full object-cover" />
            <CardDeck.Mark side="left">
              <Icon icon={X} />
            </CardDeck.Mark>
            <CardDeck.Mark side="right">
              <Icon icon={Check} />
            </CardDeck.Mark>
            <div class="flex flex-col gap-1 p-4">
              <h3 class="text-base font-semibold">{recipe().name}</h3>
              <p class="text-sm text-muted">{recipe().about}</p>
              <p class="flex gap-4 pt-1 text-sm text-muted tabular-nums">
                <span class="flex items-center gap-1.5">
                  <Icon icon={Clock} size={16} />
                  <bdi>{recipe().minutes} min</bdi>
                </span>
                <span class="flex items-center gap-1.5">
                  <Icon icon={Flame} size={16} />
                  <bdi>{recipe().energy} kcal</bdi>
                </span>
              </p>
            </div>
          </CardDeck.Card>
        )}
      </CardDeck>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Week />
    </div>
  );
}
