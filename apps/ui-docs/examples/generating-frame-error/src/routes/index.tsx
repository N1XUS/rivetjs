import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";
import emberImage from "../assets/cover-ember.jpg?image";

export const head = { title: "GeneratingFrame: Error and retry" };

// #region demo
function Poster() {
  const attempt = signal(1);
  const progress = signal(0);
  const hasFailed = signal(false);
  // Stands in for your image service: the first try fails.
  clientEffect(
    () => {
      const fails = attempt() === 1;
      const timer = setInterval(() => {
        if (fails && progress() >= 40) {
          clearInterval(timer);
          hasFailed.set(true);
          return;
        }
        progress.set(Math.min(100, progress() + 2));
        if (progress() === 100) clearInterval(timer);
      }, 80);
      return () => clearInterval(timer);
    },
    { when: "visible" },
  );
  const retry = () => {
    hasFailed.set(false);
    attempt.set(attempt() + 1);
  };
  return (
    <GeneratingFrame
      id="poster"
      class="max-w-md"
      errorLabel="The drawing service is busy."
      isDone={progress() === 100}
      progress={progress()}
      retry={
        <Button id="poster-retry" size="sm" variant="secondary" onPress={retry}>
          Try again
        </Button>
      }
      status={hasFailed() ? "error" : "active"}
    >
      <img src={emberImage.src} alt="Orange sun rising over a dark plum horizon" />
    </GeneratingFrame>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Poster />
    </div>
  );
}
