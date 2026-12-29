import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { PullToRefresh } from "@rivetjs/ui/pull-to-refresh";

export const head = { title: "PullToRefresh: Usage" };

// #region demo
interface Story {
  id: number;
  title: string;
  age: string;
}

const STORIES: Story[] = [
  { id: 1, title: "Harbour bridge closed until noon", age: "12 min" },
  { id: 2, title: "Farmers market moves to Saturday", age: "1 h" },
  { id: 3, title: "New bike lane on Mill Street", age: "3 h" },
  { id: 4, title: "Night buses run late this week", age: "5 h" },
  { id: 5, title: "Swimming pool closed for cleaning", age: "8 h" },
  { id: 6, title: "Street lights replaced in the old town", age: "1 d" },
  { id: 7, title: "Library opens a reading room", age: "2 d" },
];
const LATER = ["Tram 12 is back on its route", "Rain from six in the evening", "The museum is free on Sunday"];

/** Stands in for your request. */
const load = (count: number) =>
  new Promise<Story>((resolve) => setTimeout(() => resolve({ id: 100 + count, title: LATER[count % LATER.length]!, age: "now" }), 900));

export function News() {
  const stories = signal(STORIES);
  return (
    <PullToRefresh
      id="news"
      class="h-90 w-full max-w-sm overflow-y-auto rounded-2xl bg-surface shadow-surface"
      onRefresh={async () => {
        const story = await load(stories().length - STORIES.length);
        stories.set([story, ...stories()]);
      }}
    >
      <ul class="bg-surface">
        <For each={stories()} by={(story) => story.id}>
          {(story) => (
            <li class="flex h-14 items-center justify-between gap-4 border-b border-separator px-4 text-sm last:border-0">
              <span class="truncate">{story().title}</span>
              <span dir="ltr" class="shrink-0 text-muted">
                {story().age}
              </span>
            </li>
          )}
        </For>
      </ul>
    </PullToRefresh>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <News />
    </div>
  );
}
