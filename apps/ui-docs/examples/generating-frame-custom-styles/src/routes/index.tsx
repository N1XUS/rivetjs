import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";

export const head = { title: "GeneratingFrame: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  const isDone = signal(false);
  return (
    <div class="grid w-full max-w-md justify-items-start gap-3">
      <GeneratingFrame
        class="[--generating-frame-radius:4px] [--generating-frame-surface:var(--surface-tertiary)] [&_[data-slot=generating-frame-chip]]:start-auto [&_[data-slot=generating-frame-chip]]:end-2 [&_[data-slot=generating-frame-chip]]:rounded-sm"
        progress={60}
        isDone={isDone()}
        label="Painting"
        doneLabel="Painted"
      >
        <div class="grid size-full place-items-center bg-accent text-2xl font-semibold text-accent-foreground">Spring fair</div>
      </GeneratingFrame>
      <Button id="finish" size="sm" variant="secondary" onPress={() => isDone.set(!isDone())}>
        {isDone() ? "Paint again" : "Finish"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
