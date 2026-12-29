import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { ROVER_SIZE, ROVER_WIDTH } from "@rivetjs/cdk/rover-map";
import type { RoverPoint } from "@rivetjs/cdk/rover-map";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import type { HomeMapPen } from "../home-plan/home-map.tsx";
import { partOf } from "./plan-parts.ts";
import type { RoverRobot } from "./root-props.ts";

const SLOTS = roverMapVariants();
/** The server does not know how wide the page is: it draws the robots for a map of so many pixels. */
const USUAL_WIDTH = 360;

/** Writes a number with one digit after the point at most. */
const round = (value: number): number => +value.toFixed(1);

/** The parts of a track where a robot works, or those where it only drives. */
const trackPath = (track: readonly RoverPoint[], isWide: boolean): string =>
  track
    .map(([x, y, isWorking], i) => {
      if (!i || !!isWorking !== isWide) return "";
      const [fromX, fromY] = track[i - 1]!;
      return `M${fromX} ${fromY}L${round(x)} ${round(y)}`;
    })
    .join("");

/** What lies on the ground for a robot: the rooms it was asked to do, its track and its dock. */
export const groundPicture = (robot: RoverRobot, { flat }: HomeMapPen, plan: HomePlanShape): JSX.Element => {
  const { dock, order, place = "home", track } = robot;
  return (
    <g transform={flat()}>
      {order.map((id) => {
        const box = partOf(plan, id)?.box;
        if (!box) return null;
        const [a, b, c, d] = box;
        return (
          <rect
            class={SLOTS.pick()}
            data-place={place}
            height={d - b}
            rx={place === "garden" ? 10 : 0}
            width={c - a}
            x={a}
            y={b}
          />
        );
      })}
      {track?.length ? (
        <>
          <path
            class={SLOTS.track()}
            d={trackPath(track, true)}
            data-place={place}
            stroke-width={ROVER_WIDTH}
          />
          <path class={SLOTS.track()} d={trackPath(track, false)} data-place={place} stroke-width="3" />
        </>
      ) : null}
      <rect class={SLOTS.dock()} height="5" rx="2.5" width="24" x={dock[0] - 12} y={dock[1] + 9} />
    </g>
  );
};

/** The robot itself: a shadow, a body of plates on each other, and an eye that shows where it looks. */
export const robotPicture = (robot: RoverRobot, { flat, scale }: HomeMapPen): JSX.Element => {
  const [x, y] = robot.at ?? robot.dock;
  const size = round(Math.max(ROVER_SIZE, 7.5 / scale(USUAL_WIDTH)));
  const high = round(size * 0.36);
  const [beforeX, beforeY] = robot.track?.at(-2) ?? [x, y + 1];
  const turn = Math.atan2(y - beforeY, x - beforeX);
  return (
    <g class={SLOTS.robot()} data-caught={robot.state === "caught" ? "" : undefined}>
      <circle class={SLOTS.shade()} cx={x + 3} cy={y + 3} r={round(size * 1.12)} transform={flat()} />
      {[1, high / 2].map((z) => (
        <circle class={SLOTS.rim()} cx={x} cy={y} r={size} transform={flat(z)} />
      ))}
      <circle class={SLOTS.body()} cx={x} cy={y} r={size} transform={flat(high)} />
      <circle
        class={SLOTS.eye()}
        cx={round(x + Math.cos(turn) * size * 0.6)}
        cy={round(y + Math.sin(turn) * size * 0.6)}
        r={round(size * 0.17)}
        transform={flat(high)}
      />
    </g>
  );
};
