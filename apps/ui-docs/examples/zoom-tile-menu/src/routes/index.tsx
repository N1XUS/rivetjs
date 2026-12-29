import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { ZoomTile } from "@rivetjs/ui/zoom-tile";

import beanie from "../../../_assets/shop-beanie.jpg";
import lamp from "../../../_assets/shop-lamp.jpg";
import mug from "../../../_assets/shop-mug.jpg";
import tote from "../../../_assets/shop-tote.jpg";

export const head = { title: "ZoomTile: Look closer" };

// #region demo
const GOODS = [
  { id: "mug", name: "Stoneware mug", about: "Speckled glaze, 300 ml", price: "€18", image: mug },
  { id: "lamp", name: "Desk lamp", about: "Warm white, two joints", price: "€64", image: lamp },
  { id: "tote", name: "Canvas tote", about: "Leather handles", price: "€32", image: tote },
  { id: "beanie", name: "Wool beanie", about: "Ribbed, one size", price: "€24", image: beanie },
];

export function Goods() {
  const picked = signal<string[]>([]);
  const toggle = (id: string) => picked.set(picked().includes(id) ? picked().filter((each) => each !== id) : [...picked(), id]);
  return (
    <section class="w-full max-w-md">
      <h2 class="pb-4 text-xl font-semibold">Things we like</h2>
      <ul class="grid grid-cols-1 gap-3">
        <For each={GOODS} by={(item) => item.id}>
          {(item) => (
            <li class="flex items-center gap-4">
              <ZoomTile id={item().id} label={`Look closer: ${item().name}`} class="size-24 shrink-0">
                <img src={item().image} alt="" class="size-full object-cover" />
              </ZoomTile>
              <div class="min-w-0 flex-1 text-sm">
                <h3 class="truncate font-semibold">{item().name}</h3>
                <p class="truncate text-muted">{item().about}</p>
                <p class="pt-1 tabular-nums">{item().price}</p>
              </div>
              <Button variant={picked().includes(item().id) ? "secondary" : "tertiary"} onPress={() => toggle(item().id)}>
                {picked().includes(item().id) ? "Added" : "Add"}
              </Button>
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
    <div class="flex min-h-dvh justify-center p-4 pt-6">
      <Goods />
    </div>
  );
}
