import { EnergyFlow, type EnergyFlowLabels, type EnergyMoment } from "@rivetjs/ui/energy-flow";

export const head = { title: "EnergyFlow: In your language" };

// #region demo
const HOUR = 3_600_000;
/** Midnight in Kyiv. */
const START = Date.UTC(2026, 5, 11, 21);
const HOME = [0.3, 0.3, 0.3, 0.3, 0.3, 0.4, 0.9, 1.6, 0.8, 0.5, 0.5, 0.6, 1.4, 0.8, 0.5, 0.5, 0.6, 1.1, 2.2, 2.6, 1.9, 1.2, 0.7, 0.4, 0.3];
const DAY: EnergyMoment[] = HOME.map((home, hour) => ({
  at: START + hour * HOUR,
  home,
  sun: Math.max(0, 6.4 * Math.sin(((hour - 5) / 16) * Math.PI)),
  car: hour > 10 && hour < 16 ? 3.6 : 0,
}));
const LABELS: Partial<EnergyFlowLabels> = {
  sun: "Сонце",
  grid: "Мережа",
  home: "Дім",
  car: "Авто",
  power: (value) => `${value} кВт`,
  sells: "Сонця вистачає, решту продаємо",
  sunOnly: "Дім живе від сонця",
  gridOnly: "Енергія з мережі",
  expected: (text) => `Очікуємо: ${text.toLowerCase()}`,
  now: "Зараз",
  day: "Час доби",
};

export function Energy() {
  return <EnergyFlow id="energy" class="max-w-sm" labels={LABELS} locale="uk-UA" moments={DAY} now={START + 12.5 * HOUR} timeZone="Europe/Kyiv" />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Energy />
    </div>
  );
}
