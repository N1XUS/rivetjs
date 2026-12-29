import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { StoryViewer } from "@rivetjs/ui/story-viewer";

import kai from "../../../_assets/avatar-person-3.jpg";

export const head = { title: "StoryViewer: Poll" };

// #region demo
const MEALS = ["Ramen", "Tacos", "Salad"];

export function Poll() {
  const votes = signal([4, 2, 1]);
  const mine = signal<number | undefined>(undefined);
  return (
    <StoryViewer
      stories={[
        {
          id: "lunch",
          name: "Kai",
          image: kai,
          items: [
            { text: "", duration: 8000 },
            { text: "", duration: 6000 },
          ],
        },
      ]}
      renderItem={(_, state) => (
        <div class="flex h-full flex-col justify-center gap-3 bg-accent p-6 text-accent-foreground">
          <Show when={state.index() === 0} fallback={<p class="text-4xl font-semibold">Friday, 12:30</p>}>
            <h3 class="pb-3 text-4xl font-semibold text-balance">Lunch on Friday?</h3>
            <For each={MEALS} by={(meal) => meal}>
              {(meal, at) => (
                <button
                  type="button"
                  aria-pressed={mine() === at()}
                  class="flex h-13 items-center justify-between rounded-2xl bg-white/20 px-4 text-lg font-medium aria-pressed:bg-white aria-pressed:text-black"
                  onClick={() => {
                    if (mine() !== undefined) return;
                    mine.set(at());
                    votes.set(votes().map((count, i) => (i === at() ? count + 1 : count)));
                    state.setPaused(true);
                  }}
                >
                  <span>{meal()}</span>
                  <Show when={mine() !== undefined}>
                    <span class="tabular-nums">{votes()[at()]}</span>
                  </Show>
                </button>
              )}
            </For>
            <button type="button" class="h-11 self-end px-2 font-medium" onClick={state.next}>
              What else?
            </button>
          </Show>
        </div>
      )}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <Poll />
    </div>
  );
}
