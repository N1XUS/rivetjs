import { SensorTile } from "@rivetjs/ui/sensor-tile";

export const head = { title: "SensorTile: Languages" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

export function Kitchen() {
  return (
    <SensorTile.Group aria-label="Датчики" class="max-w-sm" now={NOW} timeZone="Europe/Kyiv">
      <SensorTile
        id="kitchen"
        locale="uk"
        name="Кухня"
        history={[
          { at: NOW - 24 * HOUR, value: 20.2 },
          { at: NOW - 7 * HOUR, value: 17.6 },
          { at: NOW, value: 21.4 },
        ]}
        limits={[{ value: 18, side: "below", level: "warning", text: "холодно" }]}
        formatOptions={{ style: "unit", unit: "celsius", minimumFractionDigits: 1 }}
        labels={{
          worst: (value, time) => `${value} о ${time}`,
          fine: "Усе гаразд",
          unknown: "Немає даних",
          history: (name) => `${name}, історія`,
        }}
      />
      <SensorTile
        locale="uk"
        name="Вхідні двері"
        events={[{ from: NOW - 5 * HOUR, to: NOW - 4.8 * HOUR }]}
        labels={{ on: "Відчинено", off: "Зачинено", last: (time) => `Відчиняли о ${time}`, history: (name) => `${name}, історія` }}
      />
    </SensorTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Kitchen />
    </div>
  );
}
