import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { SensorTile, type SensorAlarm } from "@rivetjs/ui/sensor-tile";
import { Spinner } from "@rivetjs/ui/spinner";
import { Droplet } from "lucide";

export const head = { title: "SensorTile: Custom action" };

// #region demo
const START: SensorAlarm = { kind: "water", title: "Water", text: "On the floor since 3:10 PM", action: "Close the valve" };

export function Sink() {
  const alarm = signal(START);
  /** Your request to the valve goes here. */
  const close = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    alarm.set({ kind: "water", title: "Valve closed", text: "No water in the kitchen tap", isOver: true });
  };
  return (
    <SensorTile id="sink" class="w-72" name="Under the sink" events={[]} now={Date.UTC(2026, 11, 24, 13, 10)} alarm={alarm()} onAlarmAction={close}>
      {() => (
        <>
          <SensorTile.Water />
          <SensorTile.Name />
          <SensorTile.Value />
          <SensorTile.Note />
          <SensorTile.Action class="flex items-center gap-2 ps-4">
            {(button) => (
              <>
                {button.isAsked() ? <Spinner size="sm" color="current" /> : <Icon icon={Droplet} size={20} />}
                {button.defaultChildren()}
              </>
            )}
          </SensorTile.Action>
        </>
      )}
    </SensorTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Sink />
    </div>
  );
}
