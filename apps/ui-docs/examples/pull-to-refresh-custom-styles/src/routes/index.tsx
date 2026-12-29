import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { PullToRefresh } from "@rivetjs/ui/pull-to-refresh";

export const head = { title: "PullToRefresh: Custom Styles" };

// #region demo
const TIDES = ["High, 04:12", "Low, 10:31", "High, 16:40", "Low, 22:58"];

export function Tides() {
  const status = signal("An hour ago");
  const progress = signal(0);
  return (
    <div class="w-full max-w-sm">
      <p id="tides-status" class="pb-2 text-sm text-muted">
        {status()}
      </p>
      <div class="h-1 origin-left bg-sky-600 rtl:origin-right" style={{ transform: `scaleX(${Math.min(1, progress())})` }} />
      <PullToRefresh
        id="tides"
        class="h-72 overflow-y-auto bg-sky-100 dark:bg-sky-950"
        indicatorClass="text-sky-600 [&>svg]:size-5"
        isSilent
        onProgress={(next) => progress.set(next)}
        onRefreshingChange={(isRefreshing) => status.set(isRefreshing ? "Loading" : "Just now")}
        onRefresh={() => new Promise((resolve) => setTimeout(resolve, 700))}
      >
        <ul class="min-h-72 bg-background">
          <For each={TIDES} by={(tide) => tide}>
            {(tide) => <li class="border-b border-separator py-4 text-sm">{tide()}</li>}
          </For>
        </ul>
      </PullToRefresh>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Tides />
    </div>
  );
}
