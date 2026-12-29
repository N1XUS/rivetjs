import { homeBounds } from "@rivetjs/cdk/home-plan";
import type { HomeMapPlace, HomePlanShape } from "@rivetjs/cdk/home-plan";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { createGardenColor } from "./colors.ts";
import type { HomeMapColors } from "./colors.ts";
import { GardenGround, standingGarden } from "./garden.tsx";
import { createMapPen, roundRect } from "./pen.ts";
import type { HomeMapPen } from "./pen.ts";
import { MAP_SLOTS } from "./slots.ts";
import { standingFurniture, standingWalls } from "./walls.tsx";

/** What the first picture of a map is made of. All of it is read once. */
interface HomeMapPictureProps {
  /** The home with its garden. */
  plan: HomePlanShape;
  /** What is seen: only the home, or the whole ground. */
  place: HomeMapPlace;
  /** Width divided by height of the picture. */
  aspect: number;
  /** The colors of the app, `undefined` for ours. */
  colors: HomeMapColors | undefined;
  /** What the app draws on the ground, below all that stands. */
  under: ((pen: HomeMapPen) => Content) | undefined;
}

/** The first picture of a map as SVG: the ground, the floor, then all that stands from back to front. */
export const HomeMapPicture = (props: HomeMapPictureProps): JSX.Element => {
  const { plan, under } = props;
  const garden = props.place === "garden" ? plan.garden : undefined;
  const color = createGardenColor(props.colors);
  const pen = createMapPen(plan, props.place, props.aspect);
  const bounds = homeBounds(plan);
  const standing = [
    ...standingWalls(plan, pen),
    ...standingFurniture(plan, pen),
    ...(garden ? standingGarden(garden, { pen, color }) : []),
  ].sort((one, other) => one.depth - other.depth);
  return (
    <svg aria-hidden="true" class={MAP_SLOTS.picture()} viewBox={pen.viewBox}>
      {garden ? <GardenGround pen={pen} color={color} garden={garden} /> : null}
      <rect class={MAP_SLOTS.side()} transform={pen.flat(-6)} {...roundRect(bounds, 1)} />
      <rect class={MAP_SLOTS.side()} transform={pen.flat(-3)} {...roundRect(bounds, 1)} />
      <g class={MAP_SLOTS.floor()} transform={pen.flat()}>
        {plan.rooms.map(({ box }) => (
          <rect {...roundRect(box)} />
        ))}
      </g>
      {under?.(pen)}
      {standing.map(({ draw }) => draw())}
    </svg>
  );
};
