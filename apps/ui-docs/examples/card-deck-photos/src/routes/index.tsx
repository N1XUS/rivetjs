import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { CardDeck, type SwipedCard, type SwipeDirection } from "@rivetjs/ui/card-deck";
import { ProgressBar } from "@rivetjs/ui/progress-bar";
import { Toast, ToastQueue } from "@rivetjs/ui/toast";
import { Check, Trash2 } from "lucide";
import beanie from "../assets/shop-beanie.jpg?image";
import lamp from "../assets/shop-lamp.jpg?image";
import mug from "../assets/shop-mug.jpg?image";
import runner from "../assets/shop-runner.jpg?image";
import shirt from "../assets/shop-shirt.jpg?image";
import tote from "../assets/shop-tote.jpg?image";

export const head = { title: "CardDeck: Undo from outside" };

// #region demo
const SHOTS = [
  { id: "mug", name: "Mug", src: mug.src },
  { id: "lamp", name: "Lamp", src: lamp.src },
  { id: "tote", name: "Tote bag", src: tote.src },
  { id: "beanie", name: "Beanie", src: beanie.src },
  { id: "runner", name: "Runner", src: runner.src },
  { id: "shirt", name: "Shirt", src: shirt.src },
];

const queue = new ToastQueue({ name: "shots", maxVisibleToasts: 1 });

export function Sort() {
  const swiped = signal<readonly SwipedCard[]>([]);
  const binned = (key: string, direction: SwipeDirection) => {
    if (direction === "right") return;
    const toast = queue.add({
      title: "Moved to the bin",
      description: SHOTS.find((shot) => shot.id === key)!.name,
      actionProps: {
        children: "Undo",
        onPress: () => {
          swiped.set(swiped().filter((card) => card.key !== key));
          queue.close(toast);
        },
      },
    });
  };
  return (
    <section class="flex w-full max-w-xl flex-col gap-4">
      <Toast.Provider placement="top" queue={queue} />
      <header class="mx-auto flex w-full max-w-72 flex-col gap-2">
        <div class="flex items-baseline justify-between">
          <h2 class="text-base font-semibold">New product shots</h2>
          <span id="photos-left" class="text-sm text-muted tabular-nums">
            {SHOTS.length - swiped().length} left
          </span>
        </div>
        <ProgressBar aria-label="Sorted" size="sm" value={(swiped().length / SHOTS.length) * 100}>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      </header>
      <CardDeck
        items={SHOTS}
        textValue={(shot) => shot.name}
        swiped={swiped()}
        onSwipedChange={(next) => swiped.set(next)}
        onSwipe={binned}
        renderEmptyState={() => <p class="text-sm text-muted">Everything is sorted.</p>}
        renderActions={() => (
          <CardDeck.Actions aria-label="Sort">
            <CardDeck.Action action="left" aria-label="Move to the bin">
              <Icon icon={Trash2} />
            </CardDeck.Action>
            <CardDeck.Action action="right" aria-label="Keep">
              <Icon icon={Check} />
            </CardDeck.Action>
          </CardDeck.Actions>
        )}
      >
        {(shot) => (
          <CardDeck.Card class="aspect-square bg-transparent">
            <img src={shot().src} alt="" class="size-full object-cover" />
            <CardDeck.Mark side="left">
              <Icon icon={Trash2} />
            </CardDeck.Mark>
            <CardDeck.Mark side="right">
              <Icon icon={Check} />
            </CardDeck.Mark>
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
      <Sort />
    </div>
  );
}
