import { ENERGY_STREAMS, type EnergyFlows, type EnergyStream } from "./flows.ts";
import type { EnergyLayout } from "./layout.ts";

/** One stream, drawn as a line. */
export interface EnergyRibbon {
  /** Its way, as the `d` of an SVG path. */
  path: string;
  /** Width of the stream, 0 when there is none. */
  width: number;
  /** Width of the dots that drift in it. */
  dots: number;
}

/** The four points of a curve, as x and y one after another. */
type Curve = readonly number[];

/** Where the middle of the battery and the grid are, in pixels from the left. */
const LEFT = 42;
const RIGHT = 284;
/** Less than this many pixels is no stream. */
const LEAST = 0.4;

/** Writes a number with one digit after the point at most. */
const fixed = (value: number): string => String(Math.round(value * 10) / 10);

/** The curve of every stream. Those of the sun leave it side by side. */
const curvesOf = (flows: EnergyFlows, { places, scale }: EnergyLayout): Record<EnergyStream, Curve> => {
  const [x, sunY] = places.sun ?? [163, 0];
  const homeY = places.home![1];
  const sideY = homeY - 56;
  const top = sunY + 16;
  const [battery, home, grid] = [flows.sunBattery * scale, flows.sunHome * scale, flows.sunGrid * scale];
  const start = x - (battery + home + grid) / 2;
  const toBattery = start + battery / 2;
  const toHome = start + battery + home / 2;
  const toGrid = start + battery + home + grid / 2;
  return {
    sunBattery: [toBattery, top, toBattery, top + 58, LEFT + 68, sideY, LEFT + 16, sideY],
    sunHome: [toHome, top, toHome, top + 60, x, homeY - 76, x, homeY - 16],
    sunGrid: [toGrid, top, toGrid, top + 58, RIGHT - 68, sideY, RIGHT - 16, sideY],
    batteryHome: [LEFT + 8, sideY + 10, LEFT + 20, homeY, LEFT + 50, homeY, x - 13, homeY],
    gridHome: [RIGHT - 8, sideY + 10, RIGHT - 20, homeY, RIGHT - 50, homeY, x + 13, homeY],
    batteryGrid: [LEFT + 16, sideY - 8, LEFT + 90, sideY - 26, RIGHT - 90, sideY - 26, RIGHT - 16, sideY - 8],
    gridBattery: [RIGHT - 16, sideY - 8, RIGHT - 90, sideY - 26, LEFT + 90, sideY - 26, LEFT + 16, sideY - 8],
    homeCar: [x + 16, homeY + 14, x + 40, homeY + 50, RIGHT - 66, homeY + 50, RIGHT - 16, homeY + 50],
  };
};

/** Draws one stream as wide as so many pixels of power. */
const ribbonOf = (curve: Curve, width: number): EnergyRibbon => {
  const [ax, ay, bx, by, cx, cy, dx, dy] = curve.map(fixed);
  const path = `M${ax} ${ay}C${bx} ${by} ${cx} ${cy} ${dx} ${dy}`;
  if (width < LEAST) return { path, width: 0, dots: 0 };
  return {
    path,
    width: Math.max(2, Math.round(width * 10) / 10),
    dots: Math.min(3, Math.max(1.6, Math.round(width * 1.6) / 10)),
  };
};

/** Every stream as a line as wide as the power in it. */
export function energyRibbons(flows: EnergyFlows, layout: EnergyLayout): Record<EnergyStream, EnergyRibbon> {
  const curves = curvesOf(flows, layout);
  return Object.fromEntries(
    ENERGY_STREAMS.map((name) => [name, ribbonOf(curves[name], flows[name] * layout.scale)]),
  ) as Record<EnergyStream, EnergyRibbon>;
}
