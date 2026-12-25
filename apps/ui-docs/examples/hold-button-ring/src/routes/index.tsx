import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Card } from "@rivetjs/ui/card";
import { HoldButton } from "@rivetjs/ui/hold-button";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { Icon } from "@rivetjs/kit/icon";
import { Pause, Play, Square } from "lucide";

export const head = { title: "HoldButton: Ring" };

// #region demo
export function Workout() {
  const seconds = signal(1454);
  const isRunning = signal(false);
  const isOver = signal(false);
  clientEffect(
    () => {
      if (!isRunning()) return;
      const timer = setInterval(() => seconds.update((value) => value + 1), 1000);
      return () => clearInterval(timer);
    },
    { when: "interaction" },
  );
  return (
    <Card id="workout" class="w-full max-w-xs items-center gap-6 text-center">
      <Card.Header class="items-center">
        <Card.Description id="workout-status" role="status">
          {isOver() ? "Saved to your week" : isRunning() ? "Evening run" : "Evening run, paused"}
        </Card.Description>
        <p dir="ltr" class="flex text-4xl font-semibold tracking-tight tabular-nums text-foreground">
          <AnimatedNumber value={Math.floor(seconds() / 60)} />:
          <AnimatedNumber value={seconds() % 60} formatOptions={{ minimumIntegerDigits: 2 }} />
        </p>
      </Card.Header>
      <Card.Footer class="items-center justify-center gap-6 pt-6">
        <ToggleButton isIconOnly size="lg" aria-label="Run" isSelected={isRunning} isDisabled={isOver()}>
          {isRunning() ? <Icon icon={Pause} /> : <Icon icon={Play} />}
        </ToggleButton>
        <HoldButton
          variant="ring"
          aria-label="Finish the run"
          hintLabel="Hold to finish"
          doneLabel="Finished"
          resetAfter={Infinity}
          onHold={() => {
            isRunning.set(false);
            isOver.set(true);
          }}
        >
          <Icon icon={Square} />
        </HoldButton>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Workout />
    </div>
  );
}
