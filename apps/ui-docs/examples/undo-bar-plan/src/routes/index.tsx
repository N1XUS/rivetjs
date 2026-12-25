import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { UndoBar } from "@rivetjs/ui/undo-bar";
import { Check } from "lucide";

export const head = { title: "UndoBar: Put everything back" };

// #region demo
const THINGS = [
  { id: "passport", name: "Passport", isPacked: true },
  { id: "shoes", name: "Walking shoes", isPacked: false },
  { id: "adapter", name: "Travel adapter", isPacked: true },
  { id: "book", name: "Something to read", isPacked: false },
];

export function PackingList() {
  const deleted = signal<string[]>([]);
  const change = (id: string, isDeleted: boolean) => deleted.set(isDeleted ? [...deleted(), id] : deleted().filter((each) => each !== id));
  return (
    <section class="flex w-full max-w-md flex-col gap-4">
      <div>
        <h2 class="text-xl font-semibold">Packing for Bergen</h2>
        <p id="left" class="text-sm text-muted">
          {THINGS.length - deleted().length} of {THINGS.length} left
        </p>
      </div>
      <ul class="flex flex-col gap-2">
        <For each={THINGS} by={(thing) => thing.id}>
          {(thing) => (
            <li>
              <UndoBar
                id={thing().id}
                duration={Infinity}
                isDeleted={() => deleted().includes(thing().id)}
                onDeletedChange={(isDeleted) => change(thing().id, isDeleted)}
                announcement={`${thing().name} deleted`}
              >
                <UndoBar.Content>
                  <Icon icon={Check} size={20} class={thing().isPacked ? "text-success" : "invisible"} />
                  <span>{thing().name}</span>
                  <UndoBar.Trigger aria-label={`Delete ${thing().name}`} />
                </UndoBar.Content>
              </UndoBar>
            </li>
          )}
        </For>
      </ul>
      <div class="flex flex-wrap gap-2">
        <Button id="clear" variant="tertiary" onPress={() => deleted.set(THINGS.filter((each) => each.isPacked).map((each) => each.id))}>
          Delete what is packed
        </Button>
        <Button id="back" variant="ghost" isDisabled={!deleted().length} onPress={() => deleted.set([])}>
          Put everything back
        </Button>
      </div>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4 pt-8">
      <PackingList />
    </div>
  );
}
