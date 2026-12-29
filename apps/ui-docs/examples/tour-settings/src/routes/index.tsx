import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Switch } from "@rivetjs/ui/switch";
import { Tour } from "@rivetjs/ui/tour";

export const head = { title: "Tour: A long page" };

// #region demo
const GROUPS = [
  { title: "Sound", rows: ["Messages", "Calls", "Reminders", "Everything else"] },
  { title: "On the lock screen", rows: ["Show the sender", "Show the text", "Group by app"] },
  { title: "Focus", rows: ["Quiet hours", "Let family through"] },
  { title: "Email", rows: ["Receipts", "New sign-ins", "Weekly letter"] },
];
const idOf = (row: string) => row.toLowerCase().replaceAll(" ", "-");
const STEPS = [
  { target: "#quiet-hours", title: "Quiet hours", text: "From ten in the evening until seven, nothing makes a sound." },
  { target: "#beta-badge", title: "Badges", text: "Only in the beta, so this step is left out." },
  { target: "#weekly-letter", title: "Weekly letter", text: "One email on Sunday instead of a message for each thing." },
];

export function Settings() {
  const isTouring = signal(false);
  const isSeen = signal(false);
  return (
    <section class="w-full max-w-md">
      <header class="flex items-center justify-between pb-2">
        <h2 class="text-xl font-semibold">Notifications</h2>
        <Button id="news" variant="tertiary" onPress={() => isTouring.set(true)}>
          <span id="seen">{isSeen() ? "All seen" : "2 new"}</span>
        </Button>
      </header>
      <For each={GROUPS} by={(group) => group.title}>
        {(group) => (
          <>
            <h3 class="pt-6 pb-2 text-sm text-muted">{group().title}</h3>
            <div class="rounded-2xl bg-surface px-4">
              <For each={group().rows} by={(row) => row}>
                {(row) => (
                  <div id={idOf(row())}>
                    <Switch class="w-full" defaultSelected={row() !== "Weekly letter"}>
                      <Switch.Content class="min-h-14 w-full flex-row-reverse justify-between">
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                        {row()}
                      </Switch.Content>
                    </Switch>
                  </div>
                )}
              </For>
            </div>
          </>
        )}
      </For>
      <Tour steps={STEPS} isOpen={isTouring} onEnd={() => isSeen.set(true)} />
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4 pb-10">
      <Settings />
    </div>
  );
}
