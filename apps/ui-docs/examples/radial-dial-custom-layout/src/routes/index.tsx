import { RadialDial } from "@rivetjs/ui/radial-dial";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "RadialDial: Custom layout" };

// #region demo
export function Bass() {
  return (
    <div class="flex flex-col items-center">
      <h3 class="font-medium">Bass</h3>
      <RadialDial aria-label="Bass" min={-12} max={12} labelEvery={4} defaultValue={5} unit="dB">
        {(dial) => (
          <>
            <RadialDial.Value />
            <RadialDial.Below>
              <Button id="reset" size="sm" variant="tertiary" onPress={() => dial.set(0)}>
                Flat
              </Button>
            </RadialDial.Below>
          </>
        )}
      </RadialDial>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bass />
    </div>
  );
}
