import { energyPlaces, type EnergyMoment, type EnergyPlace } from "./moments.ts";

/** The middle of something in the drawing, in pixels. */
type Middle = readonly [x: number, y: number];

/** The box of the drawing. Without a sun its row is left out, with a car there is one more. */
export interface EnergyLayout {
  /** How wide the box is, in pixels. */
  width: number;
  /** How high the box is, in pixels. */
  height: number;
  /** The middle of each place there is. */
  places: Partial<Record<EnergyPlace, Middle>>;
  /** How wide a stream is, in pixels per kilowatt. */
  scale: number;
}

/** How wide the box is, in pixels. */
const WIDTH = 326;
/** The widest a stream gets, in pixels. */
const WIDEST = 27;
/** How high the row of the sun is, in pixels. */
const SUN_ROW = 84;

/** Places everything for a day. The scale is one for all of it, so streams can be compared. */
export function energyLayout(moments: readonly EnergyMoment[], isOffGrid = false): EnergyLayout {
  const places = energyPlaces(moments, isOffGrid);
  const up = places.includes("sun") ? 0 : SUN_ROW;
  const at: Record<EnergyPlace, Middle> = {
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
