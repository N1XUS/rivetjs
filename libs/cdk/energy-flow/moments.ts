/** One moment of the day. All in kilowatts. What a home does not have is left out in every moment. */
export interface EnergyMoment {
  /** The moment, in milliseconds since 1970. */
  at: number;
  /** What the home uses, without the car. */
  home: number;
  /** What the sun gives now. */
  sun?: number;
  /** Above zero it is charged, below it gives. */
  battery?: number;
  /** Above zero it is bought, below sold. Left out, it is what is missing or left over. */
  grid?: number;
  /** What the car takes now. */
  car?: number;
  /** How full the battery is, 0 to 1. */
  store?: number;
}

/** A place power comes from or goes to. */
export type EnergyPlace = "sun" | "battery" | "grid" | "home" | "car";

/** Every number of a moment but the time. */
const KEYS = ["home", "sun", "battery", "grid", "car", "store"] as const;

/** The places a home has: those that any moment speaks about. The grid too, unless something is missing or left over nowhere. */
export function energyPlaces(moments: readonly EnergyMoment[], isOffGrid = false): EnergyPlace[] {
  /** Whether any moment speaks about a place. */
  const has = (key: "sun" | "battery" | "car"): boolean =>
    moments.some((moment) => moment[key] !== undefined);
  return [
    ...(has("sun") ? (["sun"] as const) : []),
    ...(has("battery") ? (["battery"] as const) : []),
    ...(isOffGrid ? [] : (["grid"] as const)),
    "home",
    ...(has("car") ? (["car"] as const) : []),
  ];
}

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
