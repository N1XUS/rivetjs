import { HoldButton } from "@rivetjs/ui/hold-button";

export const head = { title: "HoldButton: Custom Styles" };

// #region demo
export function Erase() {
  return (
    <HoldButton
      id="erase"
      duration={2000}
      isSilent
      labels={{ hint: "Hold for two seconds", done: "Tape is empty" }}
      class="rounded-md font-mono tracking-wide uppercase [--hold-button-background:var(--color-stone-800)] [--hold-button-fill-foreground:var(--color-stone-950)] [--hold-button-fill:var(--color-orange-400)] [--hold-button-foreground:var(--color-stone-100)]"
    >
      Erase the tape
    </HoldButton>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Erase />
    </div>
  );
}
