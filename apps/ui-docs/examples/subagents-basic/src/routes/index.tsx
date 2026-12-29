import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Subagents } from "@rivetjs/ui/subagents";
import type { Subagent } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: Usage" };

// #region demo
const HELPERS = [
  { id: "flats", name: "Flats", words: ["Reading 40 listings", "Comparing prices", "3 fit your budget"], at: [900, 2100] },
  { id: "movers", name: "Movers", words: ["Asking four companies", "Two answered", "€640, half a day"], at: [1500, 3000] },
  { id: "schools", name: "Schools", words: ["Looking at the map", "Checking free places", "Two within 10 minutes"], at: [700, 2600] },
];
/** Where everybody is after `time` milliseconds. */
const after = (time: number): Subagent[] =>
  HELPERS.map(({ id, name, words, at }) => {
    const step = at.filter((end) => time >= end).length;
    return { id, name, detail: words[step]!, status: step === 2 ? "done" : "running" };
  });

export function MoveHelpers() {
  const time = signal(3000);
  let timer: ReturnType<typeof setInterval> | undefined;
  const send = () => {
    clearInterval(timer);
    time.set(0);
    timer = setInterval(() => {
      time.update((value) => value + 100);
      if (time() >= 3000) clearInterval(timer);
    }, 100);
  };
  onCleanup(() => clearInterval(timer));
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <Subagents id="helpers" agents={after(time())} />
      <Button id="send" class="self-center" variant="secondary" onPress={send}>
        Send them again
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <MoveHelpers />
    </div>
  );
}
