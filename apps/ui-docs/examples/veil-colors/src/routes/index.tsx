import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";
import { Veil } from "@rivetjs/ui/veil";

export const head = { title: "Veil: Colours" };

// #region demo
const SETS = {
  dusk: { name: "Dusk", colors: ["#ff8a3d", "#ff4d8d", "#8a5cff", "#3b82f6"] },
  reef: { name: "Reef", colors: ["#0ea5e9", "#14b8a6", "#a7f3d0", "#6366f1"] },
  meadow: { name: "Meadow", colors: ["#84cc16", "#facc15", "#fb923c", "#22c55e"] },
  accent: { name: "Your accent", colors: ["var(--accent)", "oklch(0.7 0.19 330)"] },
};

function Colors() {
  const key = signal<string | null>("dusk");
  const isPaused = signal(false);
  const set = () => SETS[(key() ?? "dusk") as keyof typeof SETS];
  return (
    <div class="flex w-full max-w-4xl flex-col items-center gap-4">
      <section id="banner" class="flex min-h-72 w-full items-start rounded-3xl border border-separator bg-surface p-6 sm:items-center sm:p-12">
        <Veil colors={set().colors} isPaused={isPaused()} />
        <div class="grid max-w-60 gap-1">
          <h2 id="set" class="text-2xl font-semibold">
            {set().name}
          </h2>
          <p class="text-sm">{set().colors.length} colours, mixed without grey.</p>
        </div>
      </section>
      <Segment aria-label="Colours" selectedKey={key} size="sm">
        <Segment.Item id="dusk">
          <span id="c-dusk">Dusk</span>
        </Segment.Item>
        <Segment.Item id="reef">
          <span id="c-reef">Reef</span>
        </Segment.Item>
        <Segment.Item id="meadow">
          <span id="c-meadow">Meadow</span>
        </Segment.Item>
        <Segment.Item id="accent">
          <span id="c-accent">Accent</span>
        </Segment.Item>
      </Segment>
      <Button id="pause" size="sm" variant="secondary" onPress={() => isPaused.set(!isPaused())}>
        {isPaused() ? "Play motion" : "Pause motion"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Colors />
    </div>
  );
}
