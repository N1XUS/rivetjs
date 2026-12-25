// The house behind the screen: devices that are slow, one that loses its first request, and rooms that warm up. In your app this is a hub.
import { createDevice, createScenes, sceneStep, type Device } from "@rivetjs/cdk/device";
import type { LightValue } from "@rivetjs/cdk/light-tone";
import { signal, untrack, type Signal } from "@rivetjs/reactivity";

const after = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const lamp = (value: number, ms: number) => createDevice({ value, send: () => after(ms) });

/** A motor that says where it is. A newer wish stops it on its way. */
const motor = (value: number): Device<number> => {
  const blind = createDevice<number>({
    value,
    async send(goal): Promise<number | void> {
      await after(200);
      while (Math.abs(goal - blind.value()) > 0.01) {
        const now = blind.value();
        if (blind.asked() !== goal) return now;
        blind.report(now + Math.max(-0.062, Math.min(0.062, goal - now)));
        await after(100);
      }
    },
  });
  return blind;
};

export interface Climate extends Device<number> {
  room: Signal<number>;
}

/** A room that is quicker than yours: a degree in two seconds. */
const climate = (value: number, room: number): Climate => {
  const is = signal(room);
  let timer: ReturnType<typeof setInterval> | undefined;
  const set = createDevice({
    value,
    async send(goal) {
      await after(300);
      clearInterval(timer);
      timer = setInterval(() => {
        const gap = goal - untrack(is);
        if (Math.abs(gap) < 0.05) return clearInterval(timer);
        is.set(Math.round((untrack(is) + Math.sign(gap) * 0.1) * 10) / 10);
      }, 200);
    },
  });
  return { ...set, room: is };
};

export const DAY = [
  { at: 6.5, value: 21, name: "for the morning" },
  { at: 9, value: 19, name: "while you are out" },
  { at: 17, value: 22, name: "for the evening" },
  { at: 23, value: 18, name: "for the night" },
];

export function createHouse() {
  let isPlugLoose = true;
  const floor = createDevice<LightValue>({
    value: { tone: { kind: "gradient", colors: ["hsb(338, 60%, 100%)", "hsb(10, 65%, 100%)", "hsb(36, 70%, 100%)"] }, brightness: 0.6 },
    send: () => after(350),
  });
  const lamps: Record<string, Device<number>> = {
    ceiling: lamp(0, 260),
    pendant: lamp(0.8, 260),
    hall: lamp(0.35, 200),
    bed: lamp(0, 300),
    bath: lamp(0, 300),
    reading: createDevice({
      value: 0,
      async send() {
        await after(1200);
        if (!isPlugLoose) return;
        isPlugLoose = false;
        throw new Error("No power");
      },
    }),
  };
  const blinds: Record<string, Device<number>> = { livingBlind: motor(0.7), kitchenBlind: motor(0.45), bedroomBlind: motor(1) };
  const heat: Record<string, Climate> = { living: climate(22, 22), kitchen: climate(20, 20), bedroom: climate(18, 19.4), bath: climate(22.5, 22.5) };
  /** `true`: locked. */
  const door = createDevice({ value: true, send: () => after(900) });
  /** On as bright as it was asked, in the colour it has. */
  const shine = (brightness: number) => floor.ask({ ...untrack(floor.wanted), brightness });

  const step = (name: string, id: string, value: number) => sceneStep(name, (lamps[id] ?? blinds[id])!, value);
  const sofa = (brightness: number) => ({
    name: "Floor lamp",
    ask: () => shine(brightness),
    isMet: () => floor.wanted().brightness === brightness,
  });
  const scenes = createScenes({
    morning: {
      name: "Morning",
      steps: [
        step("Bedroom blind", "bedroomBlind", 1),
        step("Living room blind", "livingBlind", 1),
        step("Kitchen", "pendant", 0.8),
        sofa(0),
        step("Hall", "hall", 0),
      ],
    },
    movie: {
      name: "Movie night",
      steps: [step("Living room blind", "livingBlind", 0), step("Kitchen", "pendant", 0), sofa(0.3), step("Ceiling", "ceiling", 0), step("Hall", "hall", 0.15)],
    },
    night: {
      name: "Good night",
      steps: [
        sceneStep("Front door", door, true),
        step("Kitchen", "pendant", 0),
        sofa(0),
        step("Hall", "hall", 0.1),
        step("Reading lamp", "reading", 0.4),
        step("Bedroom blind", "bedroomBlind", 0),
      ],
    },
  });

  const states = () => ({
    ...Object.fromEntries(Object.entries({ ...lamps, ...blinds }).map(([id, device]) => [id, device.state()])),
    floor: floor.state(),
    // An unlocked door stands open on the plan.
    door: { value: door.value() ? 0 : 1 },
  });
  /** A press on the plan: on and off, up and down. */
  const toggle = (id: string) => {
    if (id === "floor") return void shine(untrack(floor.wanted).brightness ? 0 : 0.6);
    const device = lamps[id] ?? blinds[id];
    if (device) void (untrack(device.isUnanswered) ? device.retry() : device.ask(untrack(device.wanted) > 0 ? 0 : id in blinds ? 1 : 0.8));
  };
  const lightsOn = () => Object.values(lamps).filter((device) => device.value() > 0).length + (floor.value().brightness ? 1 : 0);
  return { floor, shine, lamps, blinds, heat, door, scenes, states, toggle, lightsOn };
}

export type House = ReturnType<typeof createHouse>;
