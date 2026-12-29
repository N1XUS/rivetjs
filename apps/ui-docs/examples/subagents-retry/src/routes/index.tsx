import { onCleanup, signal } from "@rivetjs/reactivity";
import { Subagents } from "@rivetjs/ui/subagents";
import type { Subagent } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: Try Again" };

// #region demo
export function Retry() {
  const movers = signal<Subagent>({ id: "movers", name: "Movers", status: "failed", detail: "No answer after 30 seconds" });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const retry = () => {
    movers.set({ id: "movers", name: "Movers", status: "running", detail: "Asking four companies" });
    timer = setTimeout(() => movers.set({ id: "movers", name: "Movers", status: "done", detail: "€640, half a day" }), 1600);
  };
  onCleanup(() => clearTimeout(timer));
  return (
    <Subagents id="helpers" class="max-w-md" agents={[{ id: "flats", name: "Flats", status: "done", detail: "3 fit your budget" }, movers()]} onRetry={retry} />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Retry />
    </div>
  );
}
