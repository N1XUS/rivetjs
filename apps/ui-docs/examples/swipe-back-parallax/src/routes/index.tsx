import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import guide from "../assets/avatar-person-4.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SwipeBack: Inner parallax" };

// #region demo
const WALKS = [
  {
    id: "dune",
    title: "Over the dunes",
    place: "Skagen",
    length: "9 km",
    image: dune.src,
    text: "Start before the wind does. The last kilometre is soft sand, so keep some water.",
  },
  {
    id: "pine",
    title: "Pine ridge",
    place: "Harz",
    length: "14 km",
    image: pine.src,
    text: "Up through the old forest, then along the ridge with a view on both sides.",
  },
  {
    id: "tide",
    title: "Between the tides",
    place: "Sylt",
    length: "6 km",
    image: tide.src,
    text: "Only at low tide. The board at the car park says when to turn around.",
  },
];

export function Walks() {
  const isOpen = signal(false);
  const walk = signal(WALKS[0]!);
  return (
    <SwipeBack id="places" class="h-full w-full" isOpen={isOpen()} onBack={() => isOpen.set(false)}>
      <SwipeBack.Under>
        <h1 class="m-0 px-6 pt-6 pb-3 text-2xl font-semibold">Walks</h1>
        <ul class="m-0 list-none p-0">
          <For each={WALKS} by={(each) => each.id}>
            {(each) => (
              <li class="walk" data-current={each().id === walk().id ? "" : undefined}>
                <button
                  type="button"
                  id={each().id}
                  class="flex w-full cursor-(--cursor-interactive) items-center gap-4 px-6 py-3 text-start -outline-offset-2"
                  onClick={() => {
                    walk.set(each());
                    isOpen.set(true);
                  }}
                >
                  <img class="size-14 flex-none rounded-2xl object-cover" src={each().image} alt="" />
                  <span class="flex flex-col">
                    <span class="font-medium">{each().title}</span>
                    <span class="text-sm text-muted">
                      {each().place}, {each().length}
                    </span>
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </SwipeBack.Under>

      <SwipeBack.Page aria-label="Walk" role="region">
        <div class="relative h-60 overflow-clip">
          {/* Trails behind the page: the finger seems to push a window over it. */}
          <SwipeBack.Layer shift="-38%" grow={1.12} class="h-full">
            <img class="size-full object-cover" src={walk().image} alt={walk().title} />
          </SwipeBack.Layer>
          <SwipeBack.Button variant="overlay" class="absolute start-3 top-3" aria-label="Back to all walks" />
        </div>
        <div class="flex flex-col gap-3 p-6">
          <SwipeBack.Layer shift="28px">
            <h2 class="m-0 text-2xl font-semibold">{walk().title}</h2>
          </SwipeBack.Layer>
          <SwipeBack.Layer shift="72px" fade={0.4} class="flex flex-col gap-3">
            <div class="flex gap-2">
              <Chip>{walk().place}</Chip>
              <Chip>{walk().length}</Chip>
            </div>
            <p class="m-0 leading-relaxed">{walk().text}</p>
          </SwipeBack.Layer>
          <SwipeBack.Layer shift="112px" fade={0} class="flex items-center gap-3 pt-3">
            <Avatar>
              <Avatar.Image src={guide.src} alt="" />
              <Avatar.Fallback>RK</Avatar.Fallback>
            </Avatar>
            <span class="flex-1 text-sm">Rosa walks it on Sunday</span>
            <Button size="sm" variant="tertiary">
              Join
            </Button>
          </SwipeBack.Layer>
        </div>
      </SwipeBack.Page>
    </SwipeBack>
  );
}
// #endregion

export default () => (
  <main class="flex h-screen items-center justify-center sm:p-6">
    <div class="h-full w-full overflow-clip sm:max-h-[560px] sm:max-w-sm sm:rounded-3xl sm:border sm:border-border">
      <Walks />
    </div>
  </main>
);
