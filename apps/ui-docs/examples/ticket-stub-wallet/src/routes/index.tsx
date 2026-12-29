import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Chip } from "@rivetjs/ui/chip";
import { TicketStub } from "@rivetjs/ui/ticket-stub";

import cherries from "../../../_assets/cherries.jpg";
import oranges from "../../../_assets/oranges.jpg";
import mug from "../../../_assets/shop-mug.jpg";

export const head = { title: "TicketStub: A strip of drinks" };

// #region demo
const DRINKS = [
  { id: "coffee", name: "Filter coffee", about: "Any size", image: mug },
  { id: "juice", name: "Orange juice", about: "Pressed here", image: oranges },
  { id: "tea", name: "Cherry iced tea", about: "Used on Friday", image: cherries },
];

export function Drinks() {
  const used = signal(["tea"]);
  const left = () => DRINKS.length - used().length;
  return (
    <section class="w-full max-w-md">
      <header class="flex items-center justify-between pb-4">
        <h2 class="text-xl font-semibold">Festival drinks</h2>
        <Chip id="left">{left() ? `${left()} left` : "None left"}</Chip>
      </header>
      <ul class="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-10 scrollbar-none">
        <For each={DRINKS} by={(drink) => drink.id}>
          {(drink) => (
            <li class="w-56 shrink-0 snap-center">
              <TicketStub
                id={drink().id}
                isTorn={used().includes(drink().id)}
                onTornChange={() => used.set([...used(), drink().id])}
                style={{ "--ticket-stub-background": "var(--surface-secondary)" }}
              >
                <TicketStub.Main>
                  <img src={drink().image} alt="" class="h-48 w-full object-cover" />
                  <div class="px-4 pt-3 pb-5 text-sm">
                    <h3 class="text-base font-semibold">{drink().name}</h3>
                    <p class="text-muted">{drink().about}</p>
                  </div>
                </TicketStub.Main>
                <TicketStub.Stub aria-label={`Tear off ${drink().name}`}>
                  <span class="font-semibold">Tear at the bar</span>
                </TicketStub.Stub>
              </TicketStub>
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
    <div class="flex min-h-dvh items-center justify-center overflow-hidden p-4">
      <Drinks />
    </div>
  );
}
