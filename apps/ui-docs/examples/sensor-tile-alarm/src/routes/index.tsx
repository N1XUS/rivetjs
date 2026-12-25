import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SensorTile, type SensorAlarm } from "@rivetjs/ui/sensor-tile";

export const head = { title: "SensorTile: Alarm without an answer" };

// #region demo
const NOW = Date.UTC(2026, 11, 24, 13, 10);

export function Smoke() {
  const alarm = signal<SensorAlarm | undefined>(undefined);
  let tries = 0;
  /** The siren does not answer the first time. */
  const silence = async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (++tries % 2) throw new Error("No answer");
    alarm.set({ title: "Siren is off", text: "Open the windows", isOver: true });
  };
  return (
    <div class="flex w-64 flex-col gap-3">
      <SensorTile
        id="smoke"
        name="Smoke, hall"
        events={[]}
        now={NOW}
        labels={{ on: "Smoke", off: "Clear" }}
        note="Checked today"
        alarm={alarm()}
        onAlarmAction={silence}
      />
      <Button
        id="toggle"
        variant="secondary"
        onPress={() => alarm.set(alarm() ? undefined : { title: "Smoke!", text: "In the hall since 3:10 PM", action: "Silence the siren" })}
      >
        {alarm() ? "Back to normal" : "Test the alarm"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Smoke />
    </div>
  );
}
