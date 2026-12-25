import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TextSwap } from "@rivetjs/ui/text-swap";

export const head = { title: "TextSwap: Usage" };

// #region demo
const LINES = ["Looking for a table", "Two seats by the window", "Booked for 19:30"];
const ANIMATIONS = ["blur", "letters", "roll", "pop"] as const;

function Presets() {
  const step = signal(0);
  const line = () => LINES[step() % LINES.length]!;
  return (
    <div class="grid w-full max-w-md gap-6">
      <dl class="grid gap-3">
        {ANIMATIONS.map((animation) => (
          <div class="flex items-baseline gap-4">
            <dt class="w-16 shrink-0 text-sm text-muted">{animation}</dt>
            <dd class="min-w-0 text-lg font-medium">
              <TextSwap id={animation} animation={animation}>
                {line()}
              </TextSwap>
            </dd>
          </div>
        ))}
      </dl>
      <Button variant="secondary" class="justify-self-start" onPress={() => step.set(step() + 1)}>
        Next line
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Presets />
    </div>
  );
}
