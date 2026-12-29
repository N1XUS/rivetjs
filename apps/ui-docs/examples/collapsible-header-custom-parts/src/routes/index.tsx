import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { CollapsibleHeader } from "@rivetjs/ui/collapsible-header";

export const head = { title: "CollapsibleHeader: Custom Parts" };

// #region demo
const STOPS = ["Harbour", "Fish market", "Old town", "Library", "Botanic garden", "University", "Stadium", "Mill Street", "Ring road", "Airport"];

export function Line() {
  const isFolded = signal(false);
  return (
    <div class="w-full max-w-sm">
      <p id="line-progress" class="pb-2 text-sm text-muted">
        {isFolded() ? "Folded" : "Open"}
      </p>
      <div class="overflow-hidden rounded-2xl bg-surface p-px shadow-surface">
        <div id="line" class="isolate h-80 overflow-y-auto rounded-[15px]" tabIndex={0} role="region" aria-label="Line 12">
          <CollapsibleHeader
            class="[--collapsible-header-background:var(--surface)]"
            isSettling={false}
            onProgress={(progress) => isFolded.set(progress === 1)}
          >
            <CollapsibleHeader.Title render={(props) => <h2 {...props} />}>
              <a href="#line">Line 12</a>
            </CollapsibleHeader.Title>
            <p data-header-progress="" class="end-4 top-14 text-sm text-success-soft-foreground">
              <span class="opacity-[calc(1-var(--collapsible-header-progress)*2)]">On time</span>
            </p>
          </CollapsibleHeader>
          <ul>
            <For each={STOPS} by={(stop) => stop}>
              {(stop) => <li class="border-b border-separator px-4 py-4 text-sm">{stop()}</li>}
            </For>
          </ul>
        </div>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Line />
    </div>
  );
}
