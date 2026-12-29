import { EnergyFlow, type EnergyMoment } from "@rivetjs/ui/energy-flow";

export const head = { title: "EnergyFlow: States" };

// #region demo
const HOUR = 3_600_000;
/** The same all day long. */
const always = (moment: Omit<EnergyMoment, "at">): EnergyMoment[] => [0, 24].map((hour) => ({ at: hour * HOUR, ...moment }));
const STATES = {
  sun: { moments: always({ sun: 4.8, home: 1.1, battery: 0, store: 1 }) },
  battery: { moments: always({ sun: 0, home: 1.4, battery: -1.4, store: 0.6 }) },
  grid: { moments: always({ sun: 0, home: 2.2, battery: 0, store: 0 }) },
  later: { moments: always({ sun: 0, home: 0.9, battery: -0.9, store: 0.4 }), at: 20 * HOUR },
};

export function States() {
  return (
    <div class="grid w-full max-w-3xl gap-x-8 gap-y-10 sm:grid-cols-2">
      {Object.entries(STATES).map(([id, state]) => (
        <EnergyFlow id={id} now={13 * HOUR} {...state} />
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}
