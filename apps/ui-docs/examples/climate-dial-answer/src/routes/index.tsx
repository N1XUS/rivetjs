import { createDevice } from "@rivetjs/cdk/device";
import { ClimateDial } from "@rivetjs/ui/climate-dial";

export const head = { title: "ClimateDial: Slow thermostat" };

// #region demo
export function Office() {
  let tries = 0;
  const thermostat = createDevice({
    value: 21,
    /** Your request goes here. The first one is lost. */
    async send() {
      await new Promise((resolve) => setTimeout(resolve, 900));
      if (++tries === 1) throw new Error("Out of reach");
    },
  });
  return (
    <ClimateDial
      id="climate"
      class="max-w-sm"
      label="Office temperature"
      room={21}
      value={thermostat.value}
      asked={thermostat.asked}
      isUnanswered={thermostat.isUnanswered}
      onChangeEnd={(value) => void thermostat.ask(value)}
      onRetry={() => void thermostat.retry()}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Office />
    </div>
  );
}
