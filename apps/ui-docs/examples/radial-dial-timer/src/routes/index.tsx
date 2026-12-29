import { onCleanup, signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { RadialDial } from "@rivetjs/ui/radial-dial";

export const head = { title: "RadialDial: Usage" };

// #region demo
const PRESETS = [5, 15, 25, 45];

export function Timer() {
  const minutes = signal(25);
  const isRunning = signal(false);
  const isDone = signal(false);
  let clock: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(clock);
    isRunning.set(false);
  };
  const start = () => {
    if (!minutes()) return;
    isDone.set(false);
    isRunning.set(true);
    // A minute takes a second here, so you can see the end.
    clock = setInterval(() => {
      minutes.set(minutes() - 1);
      if (minutes()) return;
      stop();
      isDone.set(true);
    }, 1000);
  };
  const setTo = (value: number) => {
    stop();
    isDone.set(false);
    minutes.set(value);
  };
  onCleanup(stop);

  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6">
      <div class="text-center">
        <h2 class="text-xl font-semibold">Deep work</h2>
        <p id="state" role="status" class="text-sm text-muted">
          {isDone() ? "Time is up" : isRunning() ? "Phone away, door closed" : "Turn the dial, then start"}
        </p>
      </div>
      <RadialDial
        id="timer"
        aria-label="Timer"
        labelEvery={10}
        unit="minutes"
        valueText={(value) => (value === 1 ? "1 minute" : `${value} minutes`)}
        value={minutes}
        isDone={isDone()}
        onPointerDown={stop}
      />
      <div id="presets" class="flex gap-2">
        <For each={PRESETS} by={(preset) => preset}>
          {(preset) => (
            <Button variant="tertiary" size="sm" onPress={() => setTo(preset())}>
              {preset()} min
            </Button>
          )}
        </For>
      </div>
      <Button id="toggle" fullWidth onPress={() => (isRunning() ? stop() : start())}>
        {isRunning() ? "Pause" : "Start"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Timer />
    </div>
  );
}
