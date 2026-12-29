import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";
import tideImage from "../assets/cover-tide.jpg?image";

export const head = { title: "GeneratingFrame: Usage" };

// #region demo
function Lake() {
  const run = signal(1);
  const progress = signal(0);
  // Stands in for your image service: 0 to 100 in about four seconds.
  clientEffect(
    () => {
      run();
      progress.set(0);
      const timer = setInterval(() => {
        progress.set(Math.min(100, progress() + 2));
        if (progress() === 100) clearInterval(timer);
      }, 80);
      return () => clearInterval(timer);
    },
    { when: "visible" },
  );
  return (
    <div class="grid w-full max-w-md gap-3">
      <GeneratingFrame id="lake" isDone={progress() === 100} progress={progress()}>
        <img src={tideImage.src} alt="Layered waves at dusk, deep teal under a pale sky" />
      </GeneratingFrame>
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm text-muted">Quiet waves at dusk</p>
        <Button id="lake-again" isDisabled={progress() < 100} size="sm" variant="secondary" onPress={() => run.set(run() + 1)}>
          Draw again
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Lake />
    </div>
  );
}
