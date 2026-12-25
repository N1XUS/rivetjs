// WateringZones twice: with a garden and a pump, and from right to left in German with a word that is much longer than a number. Read by
// `watering-zones.test.ts`.
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { WateringZones, type WateringZone } from "@rivetjs/ui/watering-zones";

const PLAN: HomePlanShape = {
  rooms: [{ id: "cabin", name: "Cabin", box: [0, 0, 180, 120] }],
  walls: [
    [0, 0, 180, 0],
    [0, 120, 180, 120],
    [0, 0, 0, 120],
    [180, 0, 180, 120],
  ],
  lamps: [],
  garden: {
    lot: [-140, -60, 220, 220],
    zones: [
      { id: "lawn", name: "Lawn", box: [-128, 136, 208, 208] },
      { id: "berries", name: "Berries", box: [-128, -48, -16, 124], kind: "bed" },
    ],
  },
};
const ZONES: readonly WateringZone[] = [
  { id: "lawn", name: "Lawn", minutes: 14, pressure: 1.9, flow: 5 },
  { id: "berries", name: "Berries", minutes: 6, portion: 3, soak: 10, pressure: 2.7, flow: 5 },
];
const SETTINGS = { gap: 1, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } };
const AT = Date.UTC(2026, 6, 24, 19);

export default function WateringStories() {
  return (
    <section class="flex w-full max-w-[390px] flex-col gap-10 bg-background p-4">
      <WateringZones id="garden" aria-label="Garden" plan={PLAN} settings={SETTINGS} startsAt={AT} zones={ZONES} />
      <div dir="rtl">
        <WateringZones
          id="yard"
          aria-label="Hof"
          labels={{ allAtOnce: "Alles in einem Durchgang", portion: "Auf einmal" }}
          locale="de-DE"
          settings={SETTINGS}
          startsAt={AT}
          zones={ZONES}
        />
      </div>
    </section>
  );
}
