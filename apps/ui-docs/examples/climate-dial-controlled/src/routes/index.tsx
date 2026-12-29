import { ClimateDial } from "@rivetjs/ui/climate-dial";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "ClimateDial: Controlled" };

// #region demo
export function Study() {
  const target = signal(21);
  const isSaved = signal(true);
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <ClimateDial
        label="Study temperature"
        hasVeil={false}
        room={20}
        value={target()}
        onChange={(value) => {
          target.set(value);
          isSaved.set(false);
        }}
        onChangeEnd={() => isSaved.set(true)}
      />
      <p id="said" class="text-sm text-muted">
        {target()}°{isSaved() ? ", saved" : ""}
      </p>
      <Button id="eco" size="sm" variant="secondary" onPress={() => target.set(17)}>
        Nobody home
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
