import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { LayeredCard, useLayeredCard } from "@rivetjs/ui/layered-card";
import { Plus } from "lucide";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "LayeredCard: Custom Title" };

// #region demo
function ShowAll() {
  const card = useLayeredCard();
  return (
    <Button id="all" size="sm" variant="secondary" class="absolute start-6 top-6" onPress={() => card.go("full")}>
      Show all days
    </Button>
  );
}

export function Plan() {
  const days = signal(["Train to Skagen", "Walk to Grenen", "Bikes along the beach"]);
  return (
    <LayeredCard class="mx-auto h-dvh w-full max-w-md">
      <LayeredCard.Back>
        <img src={tide.src} alt="" class="size-full object-cover" />
        <ShowAll />
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>
          {() => (
            <>
              <LayeredCard.Trigger>Your days</LayeredCard.Trigger>
              <Button isIconOnly size="sm" variant="tertiary" aria-label="Add a day" onPress={() => days.set([...days(), "Nothing planned"])}>
                <Icon icon={Plus} />
              </Button>
            </>
          )}
        </LayeredCard.Title>
        <ol id="days" class="px-6 pb-6 text-sm">
          <For each={days()} by={(_, index) => index}>
            {(day, index) => (
              <li class="flex gap-4 border-t border-separator py-4">
                <span class="text-muted tabular-nums">Day {index() + 1}</span>
                <span class="font-medium">{day()}</span>
              </li>
            )}
          </For>
        </ol>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
// #endregion

export default Plan;
