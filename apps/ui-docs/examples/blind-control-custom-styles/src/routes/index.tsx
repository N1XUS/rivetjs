import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: Custom styles" };

// #region demo
export function Cabin() {
  return (
    <BlindControl
      class="max-w-sm rounded-xl [--blind-control-grip:#7c4a21] [--blind-control-rail:#d9a066] [--blind-control-slat-shade:#a9713c] [--blind-control-slat:#d9a066] [--blind-control-view:linear-gradient(#fb923c,#fde68a)]"
      label="Cabin blind"
      defaultValue={0.4}
      defaultTilt={0.5}
    >
      <BlindControl.Scene />
      <BlindControl.Status class="justify-start px-5" />
      <BlindControl.Stops class="justify-start px-5">
        <BlindControl.Stop class="rounded-lg" value={1} />
        <BlindControl.Stop class="rounded-lg" value={0.4} />
        <BlindControl.Stop class="rounded-lg" value={0} />
      </BlindControl.Stops>
    </BlindControl>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Cabin />
    </div>
  );
}
