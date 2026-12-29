import { signal } from "@rivetjs/reactivity";
import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: Usage" };

// #region demo
export function Window() {
  const open = signal(0.4);
  const tilt = signal(0.25);
  return <BlindControl id="blind" class="max-w-sm" label="Living room blind" value={open} tilt={tilt} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Window />
    </div>
  );
}
