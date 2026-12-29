import { computed, signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { NumberStepper } from "@rivetjs/ui/number-stepper";
import { UndoBar } from "@rivetjs/ui/undo-bar";

import beanie from "../../../_assets/shop-beanie.jpg";
import lamp from "../../../_assets/shop-lamp.jpg";
import mug from "../../../_assets/shop-mug.jpg";

export const head = { title: "UndoBar: A basket with pictures" };

// #region demo
const ITEMS = [
  { id: "lamp", name: "Desk lamp", about: "Oak and linen", price: 89, picture: lamp },
  { id: "mug", name: "Mug", about: "Stoneware", price: 18, picture: mug },
  { id: "beanie", name: "Beanie", about: "Merino", price: 30, picture: beanie },
];

export function Basket() {
  const counts = signal<Record<string, number>>({ lamp: 1, mug: 1, beanie: 1 });
  const removed = signal<string[]>([]);
  const total = computed(() => ITEMS.reduce((sum, item) => sum + (removed().includes(item.id) ? 0 : item.price * counts()[item.id]!), 0));
  return (
    <Card class="w-full max-w-md gap-4 [--undo-bar-background:var(--default)]">
      <Card.Header>
        <Card.Title>Your basket</Card.Title>
      </Card.Header>
      <ul class="flex flex-col gap-2">
        <For each={ITEMS} by={(item) => item.id}>
          {(item) => (
            <li>
              <UndoBar
                id={item().id}
                labels={{ deleted: "Removed" }}
                announcement={`${item().name} removed from the basket`}
                onDeletedChange={(isGone) => removed.set(isGone ? [...removed(), item().id] : removed().filter((id) => id !== item().id))}
              >
                <UndoBar.Content class="ps-2">
                  <img src={item().picture} alt="" width={72} height={72} class="size-18 shrink-0 rounded-[10px] object-cover" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-medium">{item().name}</p>
                    <p class="mb-1 text-sm text-muted tabular-nums">
                      {item().about}, €{item().price}
                    </p>
                    <NumberStepper
                      size="sm"
                      aria-label={`How many: ${item().name}`}
                      minValue={1}
                      maxValue={9}
                      value={counts()[item().id]!}
                      onChange={(count) => counts.set({ ...counts(), [item().id]: count })}
                    >
                      <NumberStepper.Group>
                        <NumberStepper.DecrementButton />
                        <NumberStepper.Value />
                        <NumberStepper.IncrementButton />
                      </NumberStepper.Group>
                    </NumberStepper>
                  </div>
                  <UndoBar.Trigger aria-label={`Remove ${item().name}`} />
                </UndoBar.Content>
              </UndoBar>
            </li>
          )}
        </For>
      </ul>
      <Button fullWidth isDisabled={!total()}>
        Pay{" "}
        <span id="total" class="tabular-nums">
          €{total()}
        </span>
      </Button>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-8">
      <Basket />
    </div>
  );
}
