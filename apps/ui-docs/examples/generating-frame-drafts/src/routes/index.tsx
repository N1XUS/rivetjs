import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";
import bloomImage from "../assets/cover-bloom.jpg?image";
import duneImage from "../assets/cover-dune.jpg?image";
import pineImage from "../assets/cover-pine.jpg?image";
import tideImage from "../assets/cover-tide.jpg?image";

export const head = { title: "GeneratingFrame: Several drafts" };

// #region demo
const DRAFTS = [
  { id: "draft-1", src: pineImage.src, alt: "Draft 1: misty pine forest", palette: "ocean", steps: 30 },
  { id: "draft-2", src: duneImage.src, alt: "Draft 2: sand dunes", palette: "ember", steps: 55 },
  { id: "draft-3", src: tideImage.src, alt: "Draft 3: waves at dusk", palette: "ocean", steps: 45 },
  { id: "draft-4", src: bloomImage.src, alt: "Draft 4: pale petals", palette: "ember", steps: 70 },
] as const;

function Drafts() {
  const step = signal(0);
  // Stands in for your image service.
  clientEffect(
    () => {
      const timer = setInterval(() => {
        step.set(step() + 1);
        if (step() >= 70) clearInterval(timer);
      }, 80);
      return () => clearInterval(timer);
    },
    { when: "visible" },
  );
  return (
    <div class="grid w-full max-w-md gap-3">
      <div class="grid grid-cols-2 gap-2">
        {DRAFTS.map((draft) => (
          <GeneratingFrame
            id={draft.id}
            isDone={step() >= draft.steps}
            palette={draft.palette}
            progress={Math.min(100, (step() / draft.steps) * 100)}
            ratio={1}
          >
            <img src={draft.src} alt={draft.alt} />
          </GeneratingFrame>
        ))}
      </div>
      <p id="drafts-status" class="text-sm text-muted">
        {DRAFTS.filter((draft) => step() >= draft.steps).length} of {DRAFTS.length} drafts are ready
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Drafts />
    </div>
  );
}
