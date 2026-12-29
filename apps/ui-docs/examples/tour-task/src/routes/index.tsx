import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Input } from "@rivetjs/ui/input";
import { Tour, type TourStep } from "@rivetjs/ui/tour";

export const head = { title: "Tour: Steps That Ask" };

// #region demo
const COLORS = [
  { id: "blue", name: "Blue", class: "bg-accent" },
  { id: "green", name: "Green", class: "bg-success" },
  { id: "yellow", name: "Yellow", class: "bg-warning" },
];

export function NewList() {
  const isTouring = signal(false);
  const name = signal("New list");
  const color = signal("bg-default");
  const steps: TourStep[] = [
    {
      target: "#title",
      title: "Name the list",
      children: () => (
        <Input id="name" fullWidth data-tour-focus="" aria-label="Name" placeholder="Name" onInput={(event) => name.set(event.currentTarget.value)} />
      ),
    },
    {
      target: "#mark",
      title: "Choose a colour",
      children: (tour) => (
        <div class="flex gap-2">
          <For each={COLORS} by={(each) => each.id}>
            {(each) => (
              <Button
                id={each().id}
                size="sm"
                variant="tertiary"
                onPress={() => {
                  color.set(each().class);
                  tour.next();
                }}
              >
                {each().name}
              </Button>
            )}
          </For>
        </div>
      ),
    },
  ];
  return (
    <section class="grid w-full max-w-sm justify-items-start gap-6">
      <h2 class="flex items-center gap-3 text-xl font-semibold">
        <span id="mark" class={["size-6 rounded-full", color()]} />
        <span id="title">{name() || "New list"}</span>
      </h2>
      <Button id="start" onPress={() => isTouring.set(true)}>
        Set it up
      </Button>
      <Tour steps={steps} isOpen={isTouring} isAdvancingOutside={false} />
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <NewList />
    </div>
  );
}
