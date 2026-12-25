import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import { UndoBar } from "@rivetjs/ui/undo-bar";
import { CreditCard } from "lucide";

export const head = { title: "UndoBar: The server says no" };

// #region demo
const CARDS = [
  { digits: "4242", about: "Expires 08/28", isInUse: true },
  { digits: "0119", about: "Expires 02/27", isInUse: false },
  { digits: "7730", about: "Expires 11/29", isInUse: false },
];

/** Your request. Send it with `keepalive: true`: it may be the last thing the page does. */
const remove = async (card: (typeof CARDS)[number]) => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  if (card.isInUse) throw new Error("in use");
};

export function Cards() {
  const cards = signal(CARDS);
  return (
    <section class="w-full max-w-md">
      <h2 class="mb-4 text-xl font-semibold">Saved cards</h2>
      <ul class="flex flex-col gap-2">
        <For each={cards()} by={(card) => card.digits}>
          {(card) => (
            <li>
              <UndoBar
                id={`c${card().digits}`}
                duration={2500}
                label="Card removed"
                announcement={`Card ending in ${card().digits} removed`}
                errorLabel="It pays for your subscription. Choose another card there first."
                onCommit={async () => {
                  await remove(card());
                  cards.set(cards().filter((each) => each.digits !== card().digits));
                }}
              >
                <UndoBar.Content>
                  <Icon icon={CreditCard} size={20} class="shrink-0 text-muted" />
                  <span class="min-w-0">
                    <span class="block font-medium tabular-nums">Ending in {card().digits}</span>
                    <span class="block text-sm text-muted">{card().about}</span>
                  </span>
                  <UndoBar.Trigger aria-label={`Remove card ending in ${card().digits}`} />
                </UndoBar.Content>
              </UndoBar>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4 pt-8">
      <Cards />
    </div>
  );
}
