import { Button } from "@rivetjs/ui/button";
import { BlindControl, useBlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: Custom layout" };

// #region demo
/** Any component inside knows the blind, and may move it. */
function Light() {
  const blind = useBlindControl();
  const light = () => Math.round((blind.wanted() + (1 - blind.wanted()) * (1 - blind.tilt())) * 100);
  return (
    <div class="flex items-center justify-between px-5 pb-2">
      <span id="light">{light()}% of the light</span>
      <Button id="shut" size="sm" variant="secondary" onPress={() => blind.setTilt(blind.tilt() === 1 ? 0 : 1)}>
        {blind.tilt() === 1 ? "Open slats" : "Shut slats"}
      </Button>
    </div>
  );
}

export function Studio() {
  return (
    <BlindControl class="max-w-sm" label="Studio blind" defaultValue={0.2}>
      <BlindControl.Scene />
      <BlindControl.Status class="font-medium text-foreground" />
      <Light />
      <BlindControl.Stops>
        {[1, 0.7, 0.2].map((value) => (
          <BlindControl.Stop value={value} />
        ))}
      </BlindControl.Stops>
    </BlindControl>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Studio />
    </div>
  );
}
