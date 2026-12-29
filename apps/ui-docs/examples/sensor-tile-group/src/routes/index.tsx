import { timeText } from "@rivetjs/cdk/day-axis";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SensorTile, type SensorAlarm } from "@rivetjs/ui/sensor-tile";

import { bathroom, BEDROOM, DOOR, NOW, ZONE } from "../home.ts";

export const head = { title: "SensorTile: Group" };

// #region demo
/** Your request to the valve goes here. This one needs a second. */
const closeValve = () => new Promise<void>((resolve) => setTimeout(resolve, 950));
const later = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Home() {
  const alarm = signal<SensorAlarm | undefined>(undefined);
  const checked = signal("Checked 3:00 PM");
  const moment = signal<number | null>(null);
  const spill = () => alarm.set({ kind: "water", title: "Water", text: "On the floor since 3:10 PM", action: "Close the valve" });
  const close = async () => {
    await closeValve();
    alarm.set({ kind: "water", title: "Valve closed", text: "No water in the kitchen tap", isOver: true });
    await later(1900);
    checked.set("Valve is closed");
    alarm.set(undefined);
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <span id="moment" class="px-4 font-medium tabular-nums">
        {moment() === null ? "Now" : timeText(moment()!, "en-US", ZONE)}
      </span>
      <SensorTile.Group aria-label="Sensors" now={NOW} timeZone={ZONE} onScrub={(at) => moment.set(at)}>
        <SensorTile
          id="bedroom"
          name="Bedroom"
          history={BEDROOM}
          range={[17, 23.4]}
          comfort={[19, 22.6]}
          limits={[
            { value: 18.8, side: "below", level: "warning", text: "cold" },
            { value: 17, side: "below", level: "danger", text: "too cold" },
            { value: 24, side: "above", level: "warning", text: "warm" },
          ]}
          valueText={(value) => `${Number(value).toFixed(1)}°`}
        />
        <SensorTile
          id="bathroom"
          name="Bathroom"
          history={bathroom}
          range={[36, 87]}
          comfort={[40, 64]}
          limits={[
            { value: 65, side: "above", level: "warning", text: "humid" },
            { value: 75, side: "above", level: "danger", text: "too humid" },
          ]}
          valueText={(value) => `${Math.round(Number(value))} %`}
        />
        <SensorTile id="door" name="Front door" events={DOOR} labels={{ on: "Open", off: "Closed", last: (time) => `Opened ${time}` }} />
        <SensorTile id="sink" name="Under the sink" events={[]} labels={{ on: "Wet", off: "Dry" }} note={checked()} alarm={alarm()} onAlarmAction={close} />
      </SensorTile.Group>
      <Button id="spill" class="self-start" isDisabled={!!alarm()} variant="secondary" onPress={spill}>
        Spill some water
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Home />
    </div>
  );
}
