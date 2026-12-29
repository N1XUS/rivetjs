import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { PullToRefresh, usePullToRefresh } from "@rivetjs/ui/pull-to-refresh";

export const head = { title: "PullToRefresh: Custom Indicator" };

// #region demo
const Empty = () => {
  const { refresh, isRefreshing } = usePullToRefresh();
  return (
    <div class="flex flex-col items-center gap-4 pt-24 text-sm">
      <p class="text-muted">No parcels on their way</p>
      <Button variant="secondary" size="sm" isDisabled={isRefreshing()} onPress={refresh}>
        Look again
      </Button>
    </div>
  );
};

export function Post() {
  const parcels = signal<string[]>([]);
  return (
    <PullToRefresh
      id="post"
      class="h-80 w-full max-w-sm overflow-y-auto rounded-2xl bg-surface shadow-surface"
      indicatorClass="text-sm font-medium text-muted"
      indicator={({ isArmed, isRefreshing }) => (isRefreshing() ? "Asking the post office" : isArmed() ? "Let go to ask the post office" : "Post office")}
      onRefresh={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900));
        parcels.set([parcels().length === 0 ? "Parcel from Lund" : `Letter ${parcels().length} from Lund`, ...parcels()]);
      }}
    >
      <div class="min-h-80 bg-surface">
        {parcels().length === 0 ? (
          <Empty />
        ) : (
          <ul>
            <For each={parcels()} by={(parcel) => parcel}>
              {(parcel) => <li class="border-b border-separator p-4 text-sm">{parcel()}</li>}
            </For>
          </ul>
        )}
      </div>
    </PullToRefresh>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Post />
    </div>
  );
}
