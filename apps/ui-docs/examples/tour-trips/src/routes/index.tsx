import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Tour } from "@rivetjs/ui/tour";
import { Plus, Search, Share } from "lucide";

import dune from "../../../_assets/cover-dune.jpg";
import pine from "../../../_assets/cover-pine.jpg";
import tide from "../../../_assets/cover-tide.jpg";

export const head = { title: "Tour: Usage" };

// #region demo
const TRIPS = [
  { id: "island", name: "The island", about: "Fri to Sun, five of you", image: dune },
  { id: "cabin", name: "Cabin week", about: "12 to 19 August", image: pine },
  { id: "surf", name: "Surf day", about: "Sat, only if it is windy", image: tide },
];
const STEPS = [
  { target: "#search", title: "Find a trip", text: "By place, by month or by who came along." },
  { target: "#cabin", title: "Open the plan", text: "Trains, beds and who brings what." },
  { target: "#share", title: "Plan together", text: "Send it, and friends can add to it." },
  { target: "#new", title: "Start here", text: "Next time you have an idea, begin with this one." },
];

export function Trips() {
  const isTouring = signal(false);
  return (
    <section class="relative flex min-h-[calc(100dvh-2rem)] w-full max-w-md flex-col">
      <header class="flex items-center gap-2 pb-4">
        <h2 class="flex-1 text-xl font-semibold">Trips</h2>
        <Button id="search" isIconOnly variant="tertiary" aria-label="Search">
          <Icon icon={Search} />
        </Button>
        <Button id="share" isIconOnly variant="tertiary" aria-label="Share">
          <Icon icon={Share} />
        </Button>
      </header>
      <ul class="grid gap-2">
        <For each={TRIPS} by={(trip) => trip.id}>
          {(trip) => (
            <li id={trip().id} class="flex items-center gap-3 rounded-2xl bg-surface p-3 text-sm">
              <img src={trip().image} alt="" class="size-10 rounded-lg object-cover" />
              <span>
                <span class="block font-semibold">{trip().name}</span>
                <span class="text-muted">{trip().about}</span>
              </span>
            </li>
          )}
        </For>
      </ul>
      <footer class="mt-auto flex items-center justify-between pt-6">
        <Button id="start" variant="tertiary" onPress={() => isTouring.set(true)}>
          Show me around
        </Button>
        <Button id="new" isIconOnly size="lg" aria-label="New trip">
          <Icon icon={Plus} />
        </Button>
      </footer>
      <Tour steps={STEPS} isOpen={isTouring} />
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4">
      <Trips />
    </div>
  );
}
