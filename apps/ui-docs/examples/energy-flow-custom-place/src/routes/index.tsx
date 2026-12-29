import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { EnergyFlow } from "@rivetjs/ui/energy-flow";
import { Icon } from "@rivetjs/kit/icon";
import { Heater } from "lucide";

import { DAY, NOW } from "../day.ts";

export const head = { title: "EnergyFlow: Custom place" };

// #region demo
const WARM = DAY.map((moment) => ({ ...moment, car: 1.8 }));

export function Energy() {
  const isHeating = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <EnergyFlow id="energy" labels={{ car: "Heat pump" }} moments={isHeating() ? WARM : DAY} now={NOW} timeZone="Europe/Kyiv">
        <EnergyFlow.Picture>
          {(place) => (
            <EnergyFlow.Place place={place()}>
              {(state) => (
                <>
                  {place() === "car" ? (
                    <EnergyFlow.PlaceIcon>
                      <Icon icon={Heater} />
                    </EnergyFlow.PlaceIcon>
                  ) : (
                    <EnergyFlow.PlaceIcon />
                  )}
                  <EnergyFlow.PlaceValue />
                  {place() === "battery" ? (
                    <>
                      <span aria-hidden="true" class="mx-auto mt-1 block h-1 w-8 overflow-hidden rounded-full bg-default">
                        <span class="block h-full origin-left bg-success" style={{ transform: `scaleX(${state.store()})` }} />
                      </span>
                      <EnergyFlow.PlaceName>Garage, {state.storeText()}</EnergyFlow.PlaceName>
                    </>
                  ) : (
                    <EnergyFlow.PlaceName />
                  )}
                </>
              )}
            </EnergyFlow.Place>
          )}
        </EnergyFlow.Picture>
        <EnergyFlow.Head />
        <EnergyFlow.Day />
        <EnergyFlow.Hours />
      </EnergyFlow>
      <Button id="pump" class="self-start" size="sm" variant="secondary" onPress={() => isHeating.set(!isHeating())}>
        {isHeating() ? "Heat pump off" : "Heat pump on"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Energy />
    </div>
  );
}
