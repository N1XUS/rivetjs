import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";
import { Veil } from "@rivetjs/ui/veil";

export const head = { title: "Veil: Looks and Pause" };

// #region demo
function Looks() {
  const look = signal<string | null>("glow");
  const isPaused = signal(false);
  return (
    <div class="flex w-full max-w-4xl flex-col gap-4">
      <section id="field" class="flex min-h-80 w-full items-start rounded-3xl border border-separator bg-surface p-6 sm:items-center sm:p-12">
        <Veil look={(look() ?? "glow") as "glow" | "dither" | "pixel"} isPaused={isPaused()} />
        <div class="grid max-w-60 gap-2">
          <h2 class="text-2xl font-semibold">Night shift radio</h2>
          <p class="text-sm">Live from Gdansk, every weekday from 22:00.</p>
        </div>
      </section>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <Segment aria-label="Look" selectedKey={look} size="sm">
          <Segment.Item id="glow">
            <span id="v-glow">Glow</span>
          </Segment.Item>
          <Segment.Item id="dither">
            <span id="v-dither">Dither</span>
          </Segment.Item>
          <Segment.Item id="pixel">
            <span id="v-pixel">Pixel</span>
          </Segment.Item>
        </Segment>
        <Button id="pause" size="sm" variant="secondary" onPress={() => isPaused.set(!isPaused())}>
          {isPaused() ? "Play motion" : "Pause motion"}
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Looks />
    </div>
  );
}
