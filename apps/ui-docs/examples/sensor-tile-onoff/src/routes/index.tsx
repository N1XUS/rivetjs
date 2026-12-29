import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SensorTile, type SensorEvent } from "@rivetjs/ui/sensor-tile";

export const head = { title: "SensorTile: On and off" };

// #region demo
const MINUTE = 60_000;
const START = Date.UTC(2026, 11, 24, 13, 10);
const ago = (minutes: number) => START - minutes * MINUTE;

export function Garage() {
  const now = signal(START);
  const events = signal<SensorEvent[]>([
    { from: ago(1180), to: ago(1165) },
    { from: ago(505), to: ago(480) },
    { from: ago(490), to: ago(486) },
    { from: ago(130), to: ago(127) },
  ]);
  const isOpen = () => events().some(({ to }) => to === undefined);
  /** Your sensor reports this. */
  const report = () => {
    const at = now() + 5 * MINUTE;
    events.set(isOpen() ? events().map((event) => (event.to === undefined ? { ...event, to: at } : event)) : [...events(), { from: at }]);
    now.set(at);
  };
  return (
    <div class="flex w-56 flex-col gap-3">
      <SensorTile
        id="garage"
        name="Garage door"
        events={events()}
        now={now()}
        timeZone="Europe/Kyiv"
        labels={{ on: "Open", off: "Closed", last: (time) => `Opened ${time}` }}
      />
      <Button id="report" variant="secondary" onPress={report}>
        {isOpen() ? "Close it" : "Open it"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Garage />
    </div>
  );
}
