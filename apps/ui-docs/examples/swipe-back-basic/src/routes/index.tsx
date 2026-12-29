import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import { ChevronRight } from "lucide";

export const head = { title: "SwipeBack: Usage" };

// #region demo
const NOTES = [
  { id: "balcony", title: "Balcony", text: "Tomatoes to the left, basil between them. Water before nine, not in the sun." },
  { id: "bike", title: "Bike", text: "New brake pads in the back. The spare tube is 28 inch, the pump is in the cellar." },
  { id: "books", title: "Books to give back", text: "Two from Ines, one from the library until the 14th." },
];

export function Notes() {
  const isOpen = signal(false);
  // Kept while the page leaves, so it does not go empty on the way.
  const note = signal(NOTES[0]!);
  return (
    <SwipeBack id="notes" class="h-full w-full" isOpen={isOpen()} onBack={() => isOpen.set(false)}>
      <SwipeBack.Under>
        <h1 class="m-0 px-6 pt-6 pb-3 text-2xl font-semibold">Notes</h1>
        <ul class="m-0 list-none p-0">
          <For each={NOTES} by={(each) => each.id}>
            {(each) => (
              <li>
                <button
                  type="button"
                  id={each().id}
                  class="flex min-h-14 w-full cursor-(--cursor-interactive) items-center justify-between px-6 text-start -outline-offset-2 active:bg-default"
                  onClick={() => {
                    note.set(each());
                    isOpen.set(true);
                  }}
                >
                  {each().title}
                  <Icon icon={ChevronRight} class="size-5 text-muted rtl:-scale-x-100" />
                </button>
              </li>
            )}
          </For>
        </ul>
      </SwipeBack.Under>
      <SwipeBack.Page aria-label="Note" role="region">
        <div class="p-1.5">
          <SwipeBack.Button aria-label="Back to all notes" />
        </div>
        <div class="px-6 pb-6">
          <h2 class="m-0 mb-3 text-2xl font-semibold">{note().title}</h2>
          <p class="m-0 leading-relaxed">{note().text}</p>
        </div>
      </SwipeBack.Page>
    </SwipeBack>
  );
}
// #endregion

export default () => (
  <main class="flex h-screen items-center justify-center sm:p-6">
    <div class="h-full w-full overflow-clip sm:max-h-[420px] sm:max-w-sm sm:rounded-3xl sm:border sm:border-border">
      <Notes />
    </div>
  </main>
);
