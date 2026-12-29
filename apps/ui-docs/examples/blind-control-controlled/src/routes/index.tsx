import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: Controlled" };

// #region demo
export function Study() {
  const open = signal(0.5);
  const tilt = signal(0.25);
  const saved = signal("");
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <BlindControl
        label="Study blind"
        value={open}
        tilt={tilt}
        onChangeEnd={(value) => saved.set(`Saved at ${percent(value)}`)}
        onTiltChangeEnd={(value) => saved.set(`Slats saved at ${percent(value)}`)}
      />
      <p id="said" class="text-sm text-muted">
        {percent(open())} open, slats {percent(tilt())} shut. {saved()}
      </p>
      <Button id="glare" size="sm" variant="secondary" onPress={() => tilt.set(tilt() === 1 ? 0.25 : 1)}>
        Glare
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Study />
    </div>
  );
}
