import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Subagents } from "@rivetjs/ui/subagents";
import type { Subagent } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: Controlled" };

// #region demo
const DONE: Subagent[] = [
  { id: "flats", name: "Flats", status: "done", detail: "3 fit your budget" },
  { id: "movers", name: "Movers", status: "done", detail: "€640, half a day" },
];

export function Controlled() {
  const isOpen = signal(false);
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <Subagents agents={DONE} isAutoFolding={false} isExpanded={isOpen} />
      <Button id="who" class="self-center" variant="secondary" onPress={() => isOpen.set(!isOpen())}>
        {isOpen() ? "Hide who worked" : "Show who worked"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Controlled />
    </div>
  );
}
