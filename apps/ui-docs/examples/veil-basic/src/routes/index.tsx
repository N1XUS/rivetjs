import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Veil } from "@rivetjs/ui/veil";
import { Pause, Play } from "lucide";

export const head = { title: "Veil: Hero" };

// #region demo
function Hero() {
  const isPaused = signal(false);
  return (
    <section id="hero" class="flex min-h-96 w-full max-w-5xl items-start rounded-3xl border border-separator bg-surface p-6 sm:items-center sm:p-12">
      <Veil isPaused={isPaused()} />
      <div class="grid max-w-xs gap-4">
        <h1 class="text-3xl font-semibold text-balance">Plan the trip together</h1>
        <p class="text-base">Share a map, vote on places and split the bill in one spot.</p>
        <div class="flex flex-wrap gap-3">
          <Button>Start a trip</Button>
          <Button variant="secondary">See an example</Button>
          <Button
            id="pause"
            isIconOnly
            variant="ghost"
            aria-label={isPaused() ? "Play the background" : "Pause the background"}
            onPress={() => isPaused.set(!isPaused())}
          >
            {isPaused() ? <Icon icon={Play} size={16} /> : <Icon icon={Pause} size={16} />}
          </Button>
        </div>
      </div>
    </section>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Hero />
    </div>
  );
}
