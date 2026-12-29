import { ClimateDial } from "@rivetjs/ui/climate-dial";
import { Icon } from "@rivetjs/kit/icon";
import { Fan, Heater, Leaf } from "lucide";

export const head = { title: "ClimateDial: Custom icon" };

// #region demo
const SIGNS = { heat: Heater, cool: Fan, hold: Leaf };

export function Hall() {
  return (
    <ClimateDial class="max-w-sm" label="Hall temperature" defaultValue={20} room={20}>
      <ClimateDial.Light />
      <ClimateDial.Dial />
      <ClimateDial.Stepper>
        <ClimateDial.DecrementButton />
        <ClimateDial.Text>
          <ClimateDial.Status>
            {(climate) => (
              <>
                <ClimateDial.StatusIcon>{(sign) => <Icon icon={SIGNS[sign.mode()]} />}</ClimateDial.StatusIcon>
                {climate.status()}
              </>
            )}
          </ClimateDial.Status>
          <ClimateDial.Hint />
        </ClimateDial.Text>
        <ClimateDial.IncrementButton />
      </ClimateDial.Stepper>
    </ClimateDial>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Hall />
    </div>
  );
}
