import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";
import bloomImage from "../assets/cover-bloom.jpg?image";
import duneImage from "../assets/cover-dune.jpg?image";

export const head = { title: "GeneratingFrame: Keep or try again" };

// #region demo
const VERSIONS = [
  { src: duneImage.src, alt: "Sand dunes in warm evening light" },
  { src: bloomImage.src, alt: "Pale pink petals, close up" },
];

function Cover() {
  const version = signal(1);
  const shown = signal(1);
  const progress = signal(0);
  const isKept = signal(false);
  const isDone = () => progress() === 100;
  // Stands in for your image service.
  clientEffect(
    () => {
      const next = version();
      progress.set(0);
      const timer = setInterval(() => {
        progress.set(Math.min(100, progress() + 2));
        // The old picture stays until the field covers it.
        if (progress() === 50) shown.set(next);
        if (progress() === 100) clearInterval(timer);
      }, 60);
      return () => clearInterval(timer);
    },
    { when: "visible" },
  );
  const picture = () => VERSIONS[(shown() - 1) % VERSIONS.length]!;
  return (
    <Card class="w-full max-w-sm gap-0 p-2">
      <GeneratingFrame id="cover-frame" isDone={isDone()} label="Drawing the cover" progress={progress()} ratio={4 / 3}>
        <img src={picture().src} alt={picture().alt} />
      </GeneratingFrame>
      <div class="flex min-h-14 items-center gap-2 p-2">
        <p id="cover-text" class="min-w-0 flex-1 text-sm" role="status">
          {isKept() ? `Version ${version()} is your cover.` : isDone() ? "Use this cover?" : `Drawing version ${version()}`}
        </p>
        {isDone() && !isKept() ? (
          <>
            <Button id="cover-retry" size="sm" variant="tertiary" onPress={() => version.set(version() + 1)}>
              Try again
            </Button>
            <Button id="cover-keep" size="sm" onPress={() => isKept.set(true)}>
              Keep
            </Button>
          </>
        ) : null}
      </div>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Cover />
    </div>
  );
}
