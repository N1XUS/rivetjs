import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";
import { CirclePause } from "lucide";

export const head = { title: "GeneratingFrame: Custom Chip" };

// #region demo
export function Poster() {
  const isStopped = signal(false);
  return (
    <GeneratingFrame
      class="max-w-md"
      progress={42}
      status={isStopped() ? "error" : "active"}
      chip={(state) => (
        <>
          {state.defaultChildren()}
          <Button id="cancel" class="h-6" size="sm" variant="ghost" onPress={() => isStopped.set(true)}>
            Cancel
          </Button>
        </>
      )}
      errorIcon={<Icon icon={CirclePause} size={16} />}
      errorLabel="Stopped at 42%"
      retry={
        <Button id="resume" size="sm" variant="secondary" onPress={() => isStopped.set(false)}>
          Go on
        </Button>
      }
    />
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
