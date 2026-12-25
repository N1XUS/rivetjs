import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { signal } from "@rivetjs/reactivity";
import { HomePlan } from "@rivetjs/ui/home-plan";
import { ToggleButton } from "@rivetjs/ui/toggle-button";

export const head = { title: "HomePlan: A plan of your own" };

// #region demo
/** One unit is about 3 cm. Boxes are left, top, right, bottom. */
const STUDIO: HomePlanShape = {
  rooms: [
    { id: "studio", name: "Studio", box: [0, 0, 170, 130] },
    { id: "bath", name: "Bath", box: [170, 0, 260, 130] },
    { id: "workshop", name: "Workshop", box: [0, 130, 110, 240] },
  ],
  walls: [
    [0, 0, 260, 0],
    [0, 0, 0, 240],
    [260, 0, 260, 130],
    [110, 130, 260, 130],
    [110, 130, 110, 240],
    [0, 240, 110, 240],
    [170, 0, 170, 50],
    [170, 84, 170, 130],
    [0, 130, 36, 130],
    [74, 130, 110, 130],
  ],
  doors: [{ id: "door", name: "Front door", line: [130, 130, 160, 130] }],
  blinds: [{ id: "blind", name: "Blind", windows: [[40, 0, 120, 0]] }],
  lamps: [
    { id: "main", name: "Ceiling", at: [90, 66], reach: 150 },
    { id: "mirror", name: "Mirror", at: [236, 40], reach: 110, kind: "pendant" },
    { id: "bench", name: "Bench lamp", at: [24, 214], reach: 120, kind: "desk" },
  ],
  furniture: [
    { box: [8, 70, 62, 120], height: 9, corner: 6 },
    { box: [120, 8, 162, 30], height: 14, corner: 3 },
    { box: [226, 92, 254, 124], height: 9, corner: 10 },
    { box: [8, 200, 100, 232], height: 14, corner: 3 },
  ],
};

export function Studio() {
  const room = signal<string | null>(null);
  const states = { main: { value: 0.5 }, mirror: { value: 0.9 }, bench: { value: 0 }, blind: { value: 1 } };
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <HomePlan id="home" defaultView="flat" plan={STUDIO} room={room} states={states} />
      <div role="group" aria-label="Rooms" class="flex gap-2">
        {STUDIO.rooms.map(({ id, name }) => (
          <ToggleButton id={`to-${id}`} class="flex-1" isSelected={room() === id} onChange={(isOn) => room.set(isOn ? id : null)}>
            {name}
          </ToggleButton>
        ))}
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Studio />
    </div>
  );
}
