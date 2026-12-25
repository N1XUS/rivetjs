// Where the power of a home goes, as numbers and as a drawing. Pure functions: the server draws the first picture with them, the finger
// all others.

/** One moment of the day. All in kilowatts. What a home does not have is left out in every moment. */
export interface EnergyMoment {
  /** Milliseconds since 1970. */
  at: number;
  /** What the home uses, without the car. */
  home: number;
  /** What the sun gives. */
  sun?: number;
  /** Above zero it is charged, below it gives. */
  battery?: number;
  /** Above zero it is bought, below sold. Left out, it is what is missing or left over. */
  grid?: number;
  /** What the car takes. */
  car?: number;
  /** How full the battery is, 0 to 1. */
  store?: number;
}

export type EnergyPlace = "sun" | "battery" | "grid" | "home" | "car";
export type EnergyStream = "sunBattery" | "sunHome" | "sunGrid" | "batteryHome" | "batteryGrid" | "gridHome" | "gridBattery" | "homeCar";
export type EnergyFlows = Record<EnergyStream, number>;

export const ENERGY_STREAMS: readonly EnergyStream[] = ["sunBattery", "sunGrid", "sunHome", "batteryGrid", "gridBattery", "batteryHome", "gridHome", "homeCar"];

/** Which way the power takes: the sun runs the home first, then fills the battery, the rest is sold; the battery helps before the grid does. */
export function energyFlows({ sun = 0, battery = 0, home, car = 0 }: EnergyMoment): EnergyFlows {
  const use = Math.max(0, home) + Math.max(0, car);
  const light = Math.max(0, sun);
  const charge = Math.max(0, battery);
  const give = Math.max(0, -battery);
  const sunHome = Math.min(light, use);
  const sunBattery = Math.min(light - sunHome, charge);
  const batteryHome = Math.min(use - sunHome, give);
  return {
    sunHome,
    sunBattery,
    sunGrid: light - sunHome - sunBattery,
    batteryHome,
    batteryGrid: give - batteryHome,
    gridHome: use - sunHome - batteryHome,
    gridBattery: charge - sunBattery,
    homeCar: Math.max(0, car),
  };
}

/** What crosses the meter: above zero it is bought. */
export const energyGrid = (moment: EnergyMoment, flows: EnergyFlows = energyFlows(moment)): number =>
  moment.grid ?? flows.gridHome + flows.gridBattery - flows.sunGrid - flows.batteryGrid;

/** The places a home has: those that any moment speaks about. The grid too, unless something is missing or left over nowhere. */
export function energyPlaces(moments: readonly EnergyMoment[], isOffGrid = false): EnergyPlace[] {
  const has = (key: "sun" | "battery" | "car"): boolean => moments.some((moment) => moment[key] !== undefined);
  return [
    ...(has("sun") ? (["sun"] as const) : []),
    ...(has("battery") ? (["battery"] as const) : []),
    ...(isOffGrid ? [] : (["grid"] as const)),
    "home",
    ...(has("car") ? (["car"] as const) : []),
  ];
}

const KEYS = ["home", "sun", "battery", "grid", "car", "store"] as const;

/** Between two moments: everything on its way from one to the other. */
export function energyMix(a: EnergyMoment, b: EnergyMoment, share: number): EnergyMoment {
  if (share >= 1) return b;
  const mixed: EnergyMoment = { at: a.at + (b.at - a.at) * share, home: 0 };
  for (const key of KEYS) {
    const from = a[key] ?? b[key];
    const to = b[key] ?? from;
    if (from !== undefined && to !== undefined) mixed[key] = from + (to - from) * share;
  }
  return mixed;
}

/** The moment at a time, between the two around it. */
export function energyAt(moments: readonly EnergyMoment[], at: number): EnergyMoment {
  if (!moments.length) return { at, home: 0 };
  let low = 0;
  let high = moments.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (moments[middle]!.at < at) low = middle + 1;
    else high = middle;
  }
  const next = moments[low]!;
  const last = moments[low - 1];
  if (!last || at >= next.at) return next;
  return energyMix(last, next, (at - last.at) / (next.at - last.at));
}

/** The box of the drawing. Without a sun its row is left out, with a car there is one more. */
export interface EnergyLayout {
  width: number;
  height: number;
  /** Centres of the places. */
  places: Partial<Record<EnergyPlace, readonly [x: number, y: number]>>;
  /** Pixels per kilowatt. */
  scale: number;
}

const WIDTH = 326;
/** The widest a stream gets. */
const WIDEST = 27;

export function energyLayout(moments: readonly EnergyMoment[], isOffGrid = false): EnergyLayout {
  const places = energyPlaces(moments, isOffGrid);
  const up = places.includes("sun") ? 0 : 84;
  const at: Record<EnergyPlace, readonly [number, number]> = {
    sun: [163, 44],
    battery: [42, 150 - up],
    grid: [284, 150 - up],
    home: [163, 206 - up],
    car: [284, 256 - up],
  };
  const most = Math.max(1, ...moments.map(({ sun = 0, home, car = 0 }) => Math.max(sun, home + car)));
  return {
    width: WIDTH,
    height: (places.includes("car") ? 312 : 272) - up,
    places: Object.fromEntries(places.map((place) => [place, at[place]])),
    scale: WIDEST / most,
  };
}

export interface EnergyRibbon {
  path: string;
  /** Width of the stream, 0 when there is none. */
  width: number;
  /** Width of the dots that drift in it. */
  dots: number;
}

const fixed = (value: number): string => String(Math.round(value * 10) / 10);

/** Every stream as a line as wide as the power in it. */
export function energyRibbons(flows: EnergyFlows, { places, scale }: EnergyLayout): Record<EnergyStream, EnergyRibbon> {
  const [x, sunY] = places.sun ?? [163, 0];
  const homeY = places.home![1];
  const sideY = homeY - 56;
  const left = 42;
  const right = 284;
  const top = sunY + 16;
  // They leave the sun side by side.
  const wide = [flows.sunBattery, flows.sunHome, flows.sunGrid].map((power) => power * scale) as [number, number, number];
  const start = x - (wide[0] + wide[1] + wide[2]) / 2;
  const toBattery = start + wide[0] / 2;
  const toHome = start + wide[0] + wide[1] / 2;
  const toGrid = start + wide[0] + wide[1] + wide[2] / 2;
  const ways: Record<EnergyStream, readonly number[]> = {
    sunBattery: [toBattery, top, toBattery, top + 58, left + 68, sideY, left + 16, sideY],
    sunHome: [toHome, top, toHome, top + 60, x, homeY - 76, x, homeY - 16],
    sunGrid: [toGrid, top, toGrid, top + 58, right - 68, sideY, right - 16, sideY],
    batteryHome: [left + 8, sideY + 10, left + 20, homeY, left + 50, homeY, x - 13, homeY],
    gridHome: [right - 8, sideY + 10, right - 20, homeY, right - 50, homeY, x + 13, homeY],
    batteryGrid: [left + 16, sideY - 8, left + 90, sideY - 26, right - 90, sideY - 26, right - 16, sideY - 8],
    gridBattery: [right - 16, sideY - 8, right - 90, sideY - 26, left + 90, sideY - 26, left + 16, sideY - 8],
    homeCar: [x + 16, homeY + 14, x + 40, homeY + 50, right - 66, homeY + 50, right - 16, homeY + 50],
  };
  return Object.fromEntries(
    ENERGY_STREAMS.map((name) => {
      const width = flows[name] * scale;
      const [ax, ay, bx, by, cx, cy, dx, dy] = ways[name].map(fixed);
      const isThere = width >= 0.4;
      return [
        name,
        {
          path: `M${ax} ${ay}C${bx} ${by} ${cx} ${cy} ${dx} ${dy}`,
          width: isThere ? Math.max(2, Math.round(width * 10) / 10) : 0,
          dots: isThere ? Math.min(3, Math.max(1.6, Math.round(width * 1.6) / 10)) : 0,
        },
      ];
    }),
  ) as Record<EnergyStream, EnergyRibbon>;
}

export const ENERGY_DAY = { width: 960, height: 1000 } as const;

export interface EnergyDay {
  /** How far from the top the use is at a moment, 0 to 1. */
  y(at: number): number;
  /** What the sun gives, as an area, and what is used, as a line, between two moments. */
  part(from: number, to: number): { sun: string; use: string };
}

/** The day under the picture: what the sun gives and what is used. */
export function energyDay(moments: readonly EnergyMoment[], from: number, to: number): EnergyDay {
  const use = ({ home, car = 0 }: EnergyMoment): number => home + car;
  const most = Math.max(1, ...moments.map((moment) => Math.max(moment.sun ?? 0, use(moment)))) * 1.06;
  const { width, height } = ENERGY_DAY;
  const top = (value: number): number => Math.min(1, Math.max(0, 1 - value / most));
  const x = (at: number): number => Math.round(((at - from) / (to - from || 1)) * width * 10) / 10;
  const y = (value: number): number => Math.round(top(value) * height);
  return {
    y: (at) => top(use(energyAt(moments, at))),
    part(start, end) {
      if (!(end > start)) return { sun: "", use: "" };
      const inside = moments.filter(({ at }) => at > start && at < end);
      const points = [energyAt(moments, start), ...inside, energyAt(moments, end)].map((moment, i, all) => ({
        x: x(i === 0 ? start : i === all.length - 1 ? end : moment.at),
        sun: y(moment.sun ?? 0),
        use: y(use(moment)),
      }));
      const line = (key: "sun" | "use"): string => points.map((point) => `${point.x} ${point[key]}`).join("L");
      return { sun: `M${x(start)} ${height}L${line("sun")}L${x(end)} ${height}Z`, use: `M${line("use")}` };
    },
  };
}
