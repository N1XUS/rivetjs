import { homeBounds, homeView, LIGHT_FALL, openPart } from "@rivetjs/cdk/home-plan";
import type { Box, HomePlanColors, HomePlanShape, HomePlanStates, Paint } from "@rivetjs/cdk/home-plan";
import { mixRgb } from "@rivetjs/cdk/light-tone";
import type { Rgb } from "@rivetjs/cdk/light-tone";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { createThemedColor, darker, rgba, WHITE } from "./colors.ts";
import type { ThemedColor } from "./colors.ts";
import { isLost, litLamps, sunRays, windowsOf } from "./light.ts";
import type { LitLamp, PictureWindow, SunRay } from "./light.ts";
import { linePath, pathOf, rectOf } from "./shapes.ts";

const BLACK: Rgb = [0, 0, 0];

/** The part of a plan that a picture shows. */
interface PictureView {
  /** The middle of the view, from left to right. */
  readonly x: number;
  /** The middle of the view, from back to front. */
  readonly y: number;
  /** How wide the view is, in units of the plan. */
  readonly width: number;
  /** How high the view is, in units of the plan. */
  readonly height: number;
}

/** A hole in the floor, where stairs come through. */
export interface FloorHole {
  /** The edges of the hole. */
  readonly box: Box;
  /** The steps seen in it, the highest first. */
  readonly steps: readonly Box[];
}

/** What the picture of one plan is made of. All of it is read once. */
export interface HomePictureProps {
  /** The class of the `svg` element. */
  class: string;
  /** Begins the ids of all gradients, so that two homes on a page do not mix. */
  id: string;
  /** The home, or one floor of a house. */
  plan: HomePlanShape;
  /** What is known of every device, by its id. */
  states: HomePlanStates;
  /** The colors of the app, `undefined` for ours. */
  colors: HomePlanColors | undefined;
  /** How much sun comes through the windows, 0 to 1. */
  daylight: number;
  /** Id of the open room. All others are pale. */
  room: string | null | undefined;
  /** What is seen, when it is not this plan alone. */
  view?: PictureView;
  /** Where a floor of a house is among the others. */
  place?: "below" | "apart";
  /** Holes in the floor, where stairs come through. */
  holes?: readonly FloorHole[];
}

/**
 * The first picture of a home: flat, as SVG, with its light. It comes with the page and stays until the canvas shows the same.
 */
export const HomePicture = (props: HomePictureProps): JSX.Element => {
  const { plan, states, id, daylight } = props;
  const color = createThemedColor(props.colors);
  const view = props.view ?? homeView(plan, props.room);
  const lamps = litLamps(plan, states);
  const windows = windowsOf(plan, states);
  const rays = sunRays(plan, windows, daylight);
  const opened = plan.rooms.find((room) => room.id === props.room);
  return (
    <svg
      aria-hidden="true"
      class={props.class}
      data-home-plan-picture=""
      data-place={props.place}
      viewBox={`${view.x - view.width / 2} ${view.y - view.height / 2} ${view.width} ${view.height}`}
    >
      <defs>
        <LampGradients id={id} lamps={lamps} color={color} />
        <SunGradients id={id} rays={rays} daylight={daylight} color={color} />
      </defs>
      <g style={color((paint) => rgba(paint.floor))}>
        {plan.rooms.map((room) => (
          <rect {...rectOf(room.box)} />
        ))}
      </g>
      {lamps.map((lamp) => (
        <path d={lamp.shape} fill={`url(#${id}-${lamp.id})`} />
      ))}
      {rays.map((ray, i) => (
        <g clip-path={`url(#${id}-in-${i})`}>
          <path d={pathOf(ray.points)} fill={`url(#${id}-sun-${i})`} />
        </g>
      ))}
      <StairHoles holes={props.holes ?? []} color={color} />
      <g style={color((paint) => rgba(paint.ink, paint.inkShare))}>
        {(plan.furniture ?? []).map((piece) =>
          piece.isOnTop ? null : <rect {...rectOf(piece.box)} rx={piece.corner ?? 4} />,
        )}
      </g>
      <path
        data-line=""
        d={plan.walls.map(linePath).join("")}
        stroke-linecap="square"
        stroke-width="4"
        style={color((paint) => rgba(paint.cap))}
      />
      <Windows windows={windows} color={color} />
      <LampDots plan={plan} states={states} lamps={lamps} color={color} />
      {opened ? (
        <path
          clip-rule="evenodd"
          d={aroundRoom(homeBounds(plan), opened.box)}
          fill-rule="evenodd"
          style={color((paint) => rgba(paint.card, 0.78))}
        />
      ) : null}
    </svg>
  );
};

/** The whole home without one room, as an SVG path: the pale veil over all others. */
const aroundRoom = ([left, top, right, bottom]: Box, [a, b, c, d]: Box): string =>
  `M${left} ${top}H${right}V${bottom}H${left}ZM${a} ${b}H${c}V${d}H${a}Z`;

/** What every piece of the picture gets. */
interface PieceProps {
  /** Writes a color for a light and a dark page. */
  color: ThemedColor;
}

/** Props of the gradients under the light of lamps. */
interface LampGradientsProps extends PieceProps {
  /** Begins the id of each gradient. */
  id: string;
  /** All lamps that are on. */
  lamps: readonly LitLamp[];
}

/** One gradient for each lamp that is on: its light falls off with the way. */
const LampGradients = ({ id, lamps, color }: LampGradientsProps): JSX.Element => {
  /** The light of a lamp in one theme. On a light page a color is paler. */
  const lightOf = (lamp: LitLamp, paint: Paint): Rgb =>
    lamp.color ? mixRgb(lamp.color, WHITE, 0.4 * (1 - paint.dark)) : paint.lamp;
  return (
    <>
      {lamps.map((lamp) => (
        <radialGradient
          id={`${id}-${lamp.id}`}
          gradientUnits="userSpaceOnUse"
          cx={lamp.at[0]}
          cy={lamp.at[1]}
          r={lamp.reach}
        >
          {LIGHT_FALL.map(([place, strength]) => (
            <stop
              offset={place}
              style={color((paint) =>
                rgba(lightOf(lamp, paint), strength * paint.lampShare * lamp.level ** 0.75),
              )}
            />
          ))}
        </radialGradient>
      ))}
    </>
  );
};

/** Props of the gradients under the sun. */
interface SunGradientsProps extends PieceProps {
  /** Begins the id of each gradient and of each clip. */
  id: string;
  /** The sun behind all windows it comes through. */
  rays: readonly SunRay[];
  /** How much sun there is, 0 to 1. */
  daylight: number;
}

/** For each window with sun a gradient, and the room it stays in. */
const SunGradients = ({ id, rays, daylight, color }: SunGradientsProps): JSX.Element => (
  <>
    {rays.map((ray, i) => (
      <>
        <clipPath id={`${id}-in-${i}`}>
          <rect {...rectOf(ray.room.box)} />
        </clipPath>
        <linearGradient
          id={`${id}-sun-${i}`}
          gradientUnits="userSpaceOnUse"
          x1={ray.from[0]}
          y1={ray.from[1]}
          x2={ray.to[0]}
          y2={ray.to[1]}
        >
          <stop offset="0" style={color((paint) => rgba(paint.sun, paint.sunShare * daylight))} />
          <stop
            offset="1"
            style={color((paint) => rgba(paint.sun, paint.sunShare * daylight * (1 - ray.open * 0.75)))}
          />
        </linearGradient>
      </>
    ))}
  </>
);

/** Props of the holes in the floor. */
interface StairHolesProps extends PieceProps {
  /** All holes of this floor. */
  holes: readonly FloorHole[];
}

/** Dark holes with steps that get paler the deeper they are. */
const StairHoles = ({ holes, color }: StairHolesProps): JSX.Element => (
  <>
    {holes.map(({ box, steps }) => (
      <>
        <rect
          {...rectOf(box)}
          style={color((paint) => rgba(darker(paint.slab, paint.dark > 0.5 ? 0.8 : 0.72)))}
        />
        {steps.map((step, i) => (
          <rect {...rectOf(step)} style={color((paint) => rgba(darker(paint.body, 0.94), 0.8 ** (i + 1)))} />
        ))}
      </>
    ))}
  </>
);

/** Props of the windows in the walls. */
interface WindowsProps extends PieceProps {
  /** All windows, with a blind or without. */
  windows: readonly PictureWindow[];
}

/** The open part of every window: a gap in the wall with a thin line of glass. */
const Windows = ({ windows, color }: WindowsProps): JSX.Element => (
  <>
    {windows.map(({ line, open }) => {
      const path = linePath(openPart(line, open));
      return open > 0.01 ? (
        <>
          <path data-line="" d={path} stroke-width="4" style={color((paint) => rgba(paint.card))} />
          <path data-line="" d={path} stroke-width="1.6" style={color((paint) => rgba(paint.glass))} />
        </>
      ) : null;
    })}
  </>
);

/** Props of the dots where lamps are. */
interface LampDotsProps extends PieceProps {
  /** The home, or one floor of a house. */
  plan: HomePlanShape;
  /** What is known of every device, by its id. */
  states: HomePlanStates;
  /** All lamps that are on. */
  lamps: readonly LitLamp[];
}

/** A ring for each lamp that is off or did not answer, a full dot for each that is on. */
const LampDots = ({ plan, states, lamps, color }: LampDotsProps): JSX.Element => {
  /** The dot of a lamp in one theme, darker on a light page. */
  const dotOf = (lamp: LitLamp, paint: Paint): Rgb =>
    lamp.color
      ? mixRgb(mixRgb(BLACK, lamp.color, 0.84), mixRgb(lamp.color, WHITE, 0.35), paint.dark)
      : paint.dot;
  return (
    <>
      {(plan.lamps ?? []).map(({ id, at: [x, y] }) => {
        const isRed = isLost(states, id);
        if (!isRed && lamps.some((lamp) => lamp.id === id)) return null;
        return (
          <>
            <circle cx={x} cy={y} r="3.4" style={color((paint) => rgba(paint.floor))} />
            <circle
              cx={x}
              cy={y}
              data-line=""
              r="3.4"
              stroke-width="1.3"
              style={color((paint) => rgba(isRed ? paint.lost : paint.off))}
            />
          </>
        );
      })}
      {lamps.map((lamp) =>
        isLost(states, lamp.id) ? null : (
          <circle cx={lamp.at[0]} cy={lamp.at[1]} r="4" style={color((paint) => rgba(dotOf(lamp, paint)))} />
        ),
      )}
    </>
  );
};
