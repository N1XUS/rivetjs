// The map that `WateringZones` and `RoverMap` share: a home and its garden from one side. The server sends it as SVG, with everything at
// its place; the canvas of `attachHomeMap` (`@rivetjs/cdk/home-plan`) takes over. Not a component of its own.
import {
  bedRows,
  gardenPaint,
  HOME_MAP_MATRIX,
  HOME_MAP_UP,
  homeBounds,
  homeMapPoint,
  homeMapView,
  outsideOf,
  type Box,
  type GardenColors,
  type GardenPaint,
  type HomeMapPlace,
  type HomePlanColors,
  type HomePlanShape,
  type Line,
  type Point,
} from "@rivetjs/cdk/home-plan";
import type { Rgb } from "@rivetjs/cdk/light-tone";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { homeMapVariants } from "../../../styles/src/components/home-map/index.ts";
import { known } from "./home-picture.tsx";

const SLOTS = homeMapVariants();

/** Colors in any form CSS knows; everything else is worked out from them. */
export interface HomeMapColors extends Omit<HomePlanColors, "light">, GardenColors {
  /** Robots, what is chosen, what runs. @default the accent of the theme */
  accent?: string;
}

const NAMES = ["card", "floor", "walls", "furniture", "grass", "leaf", "soil", "water", "accent"] as const;
export const homeMapColors = (colors: HomeMapColors | undefined): Record<string, string> =>
  Object.fromEntries(NAMES.flatMap((name) => (colors?.[name] ? [[`--home-plan-${name}`, colors[name]]] : [])));

/** Style of something in the middle of a room or a zone. */
export function homeMapStyle(plan: HomePlanShape, place: HomeMapPlace, aspect: number, [a, b, c, d]: Box): Record<string, string> {
  const [x, y] = homeMapPoint(plan, place, aspect, (a + c) / 2, (b + d) / 2);
  return { left: `${(x * 100).toFixed(2)}%`, top: `${(y * 100).toFixed(2)}%` };
}

const css = (color: Rgb): string => `rgb(${color.map(Math.round).join(" ")})`;
const short = (value: number): number => +value.toFixed(1);
const [A, B, C, D] = HOME_MAP_MATRIX;
/** Walls and furniture are lower than in `HomePlan`, as on the canvas. */
const LOW = 0.62;

/** Glass begins at this height. */
const SILL = 11;

/** Parts of a wall between its doors. */
const wallParts = (plan: HomePlanShape, [a, b, c, d]: Line): Line[] => {
  const isFlat = b === d;
  const [from, to] = isFlat ? [Math.min(a, c), Math.max(a, c)] : [Math.min(b, d), Math.max(b, d)];
  const holes = (plan.doors ?? [])
    .filter(({ line }) => (line[1] === line[3]) === isFlat && (isFlat ? line[1] === b : line[0] === a))
    .map(({ line }) => (isFlat ? [Math.min(line[0], line[2]), Math.max(line[0], line[2])] : [Math.min(line[1], line[3]), Math.max(line[1], line[3])]))
    .sort((one, other) => one[0]! - other[0]!);
  const parts: Line[] = [];
  let start = from;
  for (const [open, close] of [...holes, [to, to]] as [number, number][]) {
    if (open > start) parts.push(isFlat ? [start, b, open, b] : [a, start, a, open]);
    start = Math.max(start, close);
  }
  return parts;
};

interface Standing {
  depth: number;
  draw: () => JSX.Element;
}

/** Draws in the first picture. */
export interface HomeMapPen {
  /** Transform of a group that lies on the ground, or `z` above it, in units of the plan. */
  flat(z?: number): string;
  at(x: number, y: number, z?: number): readonly [number, number];
  /** Pixels per unit when the picture is `width` pixels wide. */
  scale(width: number): number;
  viewBox: string;
}
const penOf = (plan: HomePlanShape, place: HomeMapPlace, aspect: number): HomeMapPen => {
  const view = homeMapView(plan, place);
  const width = Math.max(view.width, view.height * aspect);
  const height = width / aspect;
  const at = (x: number, y: number, z = 0): [number, number] => [
    short((x - view.x) * A + (y - view.y) * C),
    short((x - view.x) * B + (y - view.y) * D - z * HOME_MAP_UP),
  ];
  return {
    at,
    flat: (z = 0) => `matrix(${[A, B, C, D].map((part) => part.toFixed(4)).join(" ")} ${at(0, 0, z).join(" ")})`,
    scale: (pixels) => pixels / width,
    viewBox: `${short(-width / 2)} ${short(-height / 2)} ${short(width)} ${short(height)}`,
  };
};

const HomeMapPicture = (props: {
  plan: HomePlanShape;
  place: HomeMapPlace;
  aspect: number;
  colors: HomeMapColors | undefined;
  under: ((pen: HomeMapPen) => Content) | undefined;
}): JSX.Element => {
  const { plan, place, aspect, colors, under } = props;
  const garden = place === "garden" ? plan.garden : undefined;
  const given = { grass: known(colors?.grass), leaf: known(colors?.leaf), soil: known(colors?.soil), water: known(colors?.water) };
  const paints = [gardenPaint(false, given), gardenPaint(true, given)] as const;
  const both = (pick: (paint: GardenPaint) => string): Record<string, string> => ({ "--light": pick(paints[0]), "--dark": pick(paints[1]) });
  const of = (name: "grass" | "stripe" | "soil" | "row" | "rowSide" | "leaf" | "leafLit" | "trunk" | "stone" | "stoneTop" | "water" | "paving" | "edge") =>
    both((paint) => css(paint[name]));
  /** Parts of the home take colors of the stylesheet, so that one of yours reaches them in any form. */
  const pen = penOf(plan, place, aspect);
  const { at, flat } = pen;
  const rect = ([a, b, c, d]: Box, corner = 0) => ({ x: a, y: b, width: c - a, height: d - b, rx: corner });
  const quad = (...points: readonly (readonly [number, number, number])[]): string => `M${points.map((point) => at(...point).join(" ")).join("L")}Z`;
  const deep = (x: number, y: number): number => x * B + y * D;
  /** Between two plants of a row, as it is seen. */
  const apart = ([one, two = one]: readonly Point[]): number => Math.hypot(at(...two!)[0] - at(...one!)[0], at(...two!)[1] - at(...one!)[1]) || 1;
  const standing: Standing[] = [];
  const [left, top, right, bottom] = homeBounds(plan);

  const panes = [...(plan.windows ?? []), ...(plan.blinds ?? []).flatMap(({ windows }) => windows)];
  for (const wall of plan.walls)
    for (const line of wallParts(plan, wall)) {
      const [x, y] = [(line[0] + line[2]) / 2, (line[1] + line[3]) / 2];
      const isFlat = line[1] === line[3];
      const edge = outsideOf(plan, x, y, isFlat);
      const z = LOW * (edge === 0 ? 29 : edge < 0 && isFlat ? 42 : edge > 0 && !isFlat ? 42 : edge > 0 ? 6 : 14);
      const [a, b, c, d] = [Math.min(line[0], line[2]) - 2, Math.min(line[1], line[3]) - 2, Math.max(line[0], line[2]) + 2, Math.max(line[1], line[3]) + 2];
      standing.push({
        depth: deep(x, y),
        draw: () => (
          <>
            <path class={SLOTS.wall()} d={`${quad([a, d, 0], [c, d, 0], [c, d, z], [a, d, z])}${quad([a, b, 0], [a, d, 0], [a, d, z], [a, b, z])}`} />
            {z > SILL && edge
              ? panes
                  .filter(([p, q, r, t]) =>
                    isFlat ? q === t && q === line[1] && p >= line[0] && r <= line[2] : p === r && p === line[0] && q >= line[1] && t <= line[3],
                  )
                  .map(([p, q, r, t]) => (
                    <path
                      class={SLOTS.glass()}
                      d={isFlat ? quad([p, d, SILL], [r, d, SILL], [r, d, z], [p, d, z]) : quad([a, q, SILL], [a, t, SILL], [a, t, z], [a, q, z])}
                    />
                  ))
              : null}
            <path class={SLOTS.cap()} d={quad([a, b, z], [c, b, z], [c, d, z], [a, d, z])} />
          </>
        ),
      });
    }
  for (const { box, height: tall, corner = 4 } of plan.furniture ?? [])
    standing.push({
      depth: deep((box[0] + box[2]) / 2, (box[1] + box[3]) / 2),
      draw: () => (
        <>
          <rect class={SLOTS.side()} transform={flat()} {...rect(box, corner)} />
          <rect class={SLOTS.side()} transform={flat((tall * LOW) / 2)} {...rect(box, corner)} />
          <rect class={SLOTS.body()} transform={flat(tall * LOW)} {...rect(box, corner)} />
        </>
      ),
    });
  const ball = (x: number, y: number, z: number, size: number): JSX.Element => {
    const [cx, cy] = at(x, y, z);
    return (
      <>
        <circle cx={cx} cy={cy} r={size} style={of("leaf")} />
        <circle cx={short(cx - size * 0.13)} cy={short(cy - size * 0.15)} r={short(size * 0.8)} style={of("leafLit")} />
      </>
    );
  };
  if (garden) {
    for (const {
      at: [x, y],
      size,
    } of garden.trees ?? [])
      standing.push({
        depth: deep(x, y),
        draw: () => (
          <>
            <path data-line="" d={`M${at(x, y).join(" ")}L${at(x, y, size).join(" ")}`} stroke-width="4.5" style={of("trunk")} />
            {ball(x, y, size * 1.55, size)}
          </>
        ),
      });
    for (const {
      at: [x, y],
      size,
    } of garden.bushes ?? [])
      standing.push({ depth: deep(x, y), draw: () => ball(x, y, size * 0.8, size) });
    for (const zone of garden.zones)
      if (zone.kind === "bed")
        for (const { box, plants } of bedRows(zone))
          standing.push({
            depth: deep((box[0] + box[2]) / 2, box[3]),
            draw: () => (
              <>
                <rect style={of("rowSide")} transform={flat()} {...rect(box, 5)} />
                <rect style={of("row")} transform={flat(4)} {...rect(box, 5)} />
                {/* Round ends of dashes without a length: plants. */}
                <path
                  data-line=""
                  d={`M${at(...plants[0]!, 6).join(" ")}L${at(...plants.at(-1)!, 6).join(" ")}`}
                  stroke-dasharray={`0.01 ${short(apart(plants))}`}
                  stroke-linecap="round"
                  stroke-width="11"
                  style={of("leaf")}
                />
              </>
            ),
          });
    const { well } = garden;
    if (well)
      standing.push({
        depth: deep(...well),
        draw: () => (
          <>
            {[0, 4.5].map((z) => (
              <circle cx={well[0]} cy={well[1]} r="22" style={of("stone")} transform={flat(z)} />
            ))}
            <circle cx={well[0]} cy={well[1]} r="22" style={of("stoneTop")} transform={flat(9)} />
            <circle cx={well[0]} cy={well[1]} opacity="0.62" r="15" style={of("water")} transform={flat(9)} />
          </>
        ),
      });
  }
  standing.sort((one, other) => one.depth - other.depth);

  return (
    <svg aria-hidden="true" class={SLOTS.picture()} viewBox={pen.viewBox}>
      {garden ? (
        <>
          <rect style={of("edge")} transform={flat(-9)} {...rect(garden.lot, 16)} />
          <rect style={of("edge")} transform={flat(-4.5)} {...rect(garden.lot, 16)} />
          <g transform={flat()}>
            <rect style={of("paving")} {...rect(garden.lot, 16)} />
            {garden.zones.map(({ box, kind }) => (
              <rect style={of(kind === "bed" ? "soil" : "grass")} {...rect(box, 10)} />
            ))}
          </g>
        </>
      ) : null}
      <rect class={SLOTS.side()} transform={flat(-6)} {...rect([left, top, right, bottom], 1)} />
      <rect class={SLOTS.side()} transform={flat(-3)} {...rect([left, top, right, bottom], 1)} />
      <g class={SLOTS.floor()} transform={flat()}>
        {plan.rooms.map(({ box }) => (
          <rect {...rect(box)} />
        ))}
      </g>
      {under?.(pen)}
      {standing.map(({ draw }) => draw())}
    </svg>
  );
};

export interface HomeMapProps {
  plan: HomePlanShape;
  /** What the server draws. Later the canvas follows the options of `attachHomeMap`. */
  place: HomeMapPlace;
  /** Width divided by height, from `homeMapShape`. */
  aspect: number;
  colors: HomeMapColors | undefined;
  /** On the ground of the first picture. */
  under?: (pen: HomeMapPen) => Content;
  /** Over everything, also over the buttons. With it there is a second canvas for `over` of `attachHomeMap`. */
  over?: (pen: HomeMapPen) => Content;
  /** Buttons of the parts, each with `data-home-map-part`. */
  children?: Content;
}

/** Inside a box that `attachHomeMap` gets: picture, canvas and whatever lies over them. */
export const HomeMap = (props: HomeMapProps): JSX.Element => (
  <>
    {untrack(() => (
      <HomeMapPicture aspect={props.aspect} colors={props.colors} place={props.place} plan={props.plan} under={props.under} />
    ))}
    <canvas aria-hidden="true" class={SLOTS.canvas()} data-home-map-canvas="" />
    {props.children}
    {untrack(() => {
      const { over } = props;
      if (!over) return null;
      const pen = penOf(props.plan, props.place, props.aspect);
      return (
        <>
          <svg aria-hidden="true" class={`${SLOTS.picture()} ${SLOTS.top()}`} viewBox={pen.viewBox}>
            {over(pen)}
          </svg>
          <canvas aria-hidden="true" class={`${SLOTS.canvas()} ${SLOTS.top()}`} data-home-map-top="" />
        </>
      );
    })}
  </>
);

export const HOME_MAP: { root: string; part: string; partName: string } = {
  root: SLOTS.base(),
  part: SLOTS.part(),
  partName: SLOTS.partName(),
};
