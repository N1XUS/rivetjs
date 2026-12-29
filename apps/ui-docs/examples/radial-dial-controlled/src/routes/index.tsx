import { RadialDial } from "@rivetjs/ui/radial-dial";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "RadialDial: Controlled" };

// #region demo
export function Brightness() {
  const value = signal(30);
  const saved = signal(30);
  return (
    <div class="flex flex-col items-center gap-4">
      <RadialDial
        aria-label="Brightness"
        max={100}
        unit="percent"
        value={value()}
        onChange={(next) => value.set(next)}
        onChangeEnd={(next) => saved.set(next)}
      />
      <p id="said" class="text-sm text-muted">
        {value()}, saved {saved()}
      </p>
      <Button id="bright" size="sm" variant="secondary" onPress={() => value.set(80)}>
        Reading light
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Brightness />
    </div>
  );
}
