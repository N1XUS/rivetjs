import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Tour, useTour } from "@rivetjs/ui/tour";
import { Mic, Pause, Scissors } from "lucide";

export const head = { title: "Tour: Your Own Note" };

// #region demo
const STEPS = [
  { target: "#record", title: "Record", text: "It goes on when the screen is off." },
  { target: "#pause", title: "Pause", text: "Go on later in the same take." },
  { target: "#cut", title: "Cut", text: "Take out what nobody needs to hear." },
];

const Counter = () => {
  const tour = useTour();
  return (
    <p class="flex items-center justify-between text-sm text-muted">
      <span id="count" class="tabular-nums">
        {tour.index() + 1} of {tour.count()}
      </span>
      <Button id="skip" size="sm" variant="ghost" onPress={tour.close}>
        Skip
      </Button>
    </p>
  );
};

export function Recorder() {
  const isTouring = signal(false);
  const seen = signal(0);
  const start = () => {
    seen.set(1);
    isTouring.set(true);
  };
  return (
    <section class="grid justify-items-center gap-8">
      <div class="flex gap-3">
        <Button id="record" isIconOnly size="lg" aria-label="Record">
          <Icon icon={Mic} />
        </Button>
        <Button id="pause" isIconOnly size="lg" variant="tertiary" aria-label="Pause">
          <Icon icon={Pause} />
        </Button>
        <Button id="cut" isIconOnly size="lg" variant="tertiary" aria-label="Cut">
          <Icon icon={Scissors} />
        </Button>
      </div>
      <Button id="start" variant="tertiary" onPress={start}>
        How it works
      </Button>
      <p id="seen" role="status" class="text-sm text-muted">
        {seen()} of {STEPS.length} seen
      </p>
      <Tour steps={STEPS} isOpen={isTouring} onStepChange={(step) => seen.set(Math.max(seen(), step + 1))} class="gap-3 p-4">
        <Counter />
        <Tour.Step />
        <Tour.Next variant="primary" class="w-full text-accent-foreground" />
      </Tour>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Recorder />
    </div>
  );
}
