import { signal } from "@rivetjs/reactivity";
import { clientEffect, For } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { RelativeTime } from "@rivetjs/ui/relative-time";
import { Widget } from "@rivetjs/ui/widget";

export const head = { title: "RelativeTime: Notifications" };

// #region demo
/** This page is built ahead of time, so the demo moves its dates next to today. Your loader sends `now` instead. */
function demoClock() {
  const now = signal(Date.UTC(2026, 11, 23, 12));
  clientEffect(() => void now.set(Date.now()), { when: "visible" });
  return now;
}

const PEOPLE = [
  { initials: "MK", name: "Marta Koval", action: "commented on the invoice layout" },
  { initials: "JL", name: "Jonas Lind", action: "merged “Faster search”" },
  { initials: "AO", name: "Ada Obi", action: "asked for a review" },
  { initials: "TS", name: "Tom Sato", action: "invited you to Atlas" },
];

function Notifications() {
  const now = demoClock();
  /** Newest first: who, and how long before `now` (negative: added since). */
  const entries = signal([
    { id: 3, person: 0, age: 4 * 60_000 },
    { id: 2, person: 1, age: 52 * 60_000 },
    { id: 1, person: 3, age: 31 * 3_600_000 },
  ]);
  const add = () => {
    const id = entries()[0]!.id + 1;
    entries.set([{ id, person: id % PEOPLE.length, age: now() - Date.now() }, ...entries()].slice(0, 5));
  };
  return (
    <Widget class="w-full max-w-md">
      <Widget.Header class="flex-row items-center justify-between">
        <Widget.Title>Notifications</Widget.Title>
        <Button size="sm" variant="ghost" onPress={add}>
          Add one
        </Button>
      </Widget.Header>
      <Widget.Content class="px-4 py-2">
        <ul id="list" class="divide-y divide-separator">
          <For each={entries} by={(entry) => entry.id}>
            {(entry) => (
              <li class="flex items-center gap-3 py-3">
                <Avatar size="sm">
                  <Avatar.Fallback>{PEOPLE[entry().person]!.initials}</Avatar.Fallback>
                </Avatar>
                <p class="min-w-0 flex-1 text-sm">
                  <span class="font-medium">{PEOPLE[entry().person]!.name}</span> {PEOPLE[entry().person]!.action}
                </p>
                <RelativeTime class="text-xs text-muted" date={now() - entry().age} now={now()} format="narrow" />
              </li>
            )}
          </For>
        </ul>
      </Widget.Content>
    </Widget>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Notifications />
    </div>
  );
}
