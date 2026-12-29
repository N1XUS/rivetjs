import { homeMapPoint } from "@rivetjs/cdk/home-plan";
import type { Box, HomeMapPlace, HomePlanShape } from "@rivetjs/cdk/home-plan";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { HomeMapColors } from "./map/colors.ts";
import { createMapPen } from "./map/pen.ts";
import type { HomeMapPen } from "./map/pen.ts";
import { HomeMapPicture } from "./map/picture.tsx";
import { MAP_SLOTS } from "./map/slots.ts";

export { homeMapColors } from "./map/colors.ts";
export type { HomeMapColors } from "./map/colors.ts";
export type { HomeMapPen } from "./map/pen.ts";

/** Classes for the parts that `RoverMap` and `WateringZones` write themselves. */
interface HomeMapClasses {
  /** The box that holds the picture, the canvas and all parts. */
  root: string;
  /** Something at a place of the plan. */
  marker: string;
  /** The button on a room or a zone. */
  part: string;
  /** The name in the middle of a room or a zone. */
  partName: string;
}

export const HOME_MAP: HomeMapClasses = {
  root: MAP_SLOTS.base(),
  marker: MAP_SLOTS.marker(),
  part: MAP_SLOTS.part(),
  partName: MAP_SLOTS.partName(),
};

/** Style of something in the middle of a room or a zone. */
export function homeMapStyle(
  plan: HomePlanShape,
  place: HomeMapPlace,
  aspect: number,
  [a, b, c, d]: Box,
): Record<string, string> {
  const [x, y] = homeMapPoint(plan, place, aspect, (a + c) / 2, (b + d) / 2);
  return { left: `${(x * 100).toFixed(2)}%`, top: `${(y * 100).toFixed(2)}%` };
}

/** What a map shows, and what `RoverMap` or `WateringZones` adds to it. */
export interface HomeMapProps {
  /** The home, with its garden when it has one. */
  plan: HomePlanShape;
  /** What the server draws. Later the canvas follows the options of `attachHomeMap`. */
  place: HomeMapPlace;
  /** Width divided by height, from `homeMapShape`. */
  aspect: number;
  /** The colors of the app, `undefined` for ours. */
  colors: HomeMapColors | undefined;
  /** Drawn on the ground of the first picture. */
  under?: (pen: HomeMapPen) => Content;
  /** Over everything, also over the buttons. With it there is a second canvas for `over` of `attachHomeMap`. */
  over?: (pen: HomeMapPen) => Content;
  /** Read by the first picture: when it changes, that picture is drawn again. The canvas has its own way. */
  redraw?: () => unknown;
  /** Buttons of the parts, each with `data-home-map-part`. */
  children?: Content;
}

/** Inside a box that `attachHomeMap` gets: the picture of the server, the canvas and whatever lies over them. */
export const HomeMap = (props: HomeMapProps): JSX.Element => {
  /** The first picture. It is made again only when `redraw` says so. */
  const picture = (): Content => {
    props.redraw?.();
    return untrack(() => (
      <HomeMapPicture
        aspect={props.aspect}
        colors={props.colors}
        place={props.place}
        plan={props.plan}
        under={props.under}
      />
    ));
  };
  /** The picture over the buttons and its canvas, when there is something to draw there. */
  const top = (): Content => {
    props.redraw?.();
    return untrack(() => {
      const { over } = props;
      if (!over) return null;
      const pen = createMapPen(props.plan, props.place, props.aspect);
      return (
        <>
          <svg aria-hidden="true" class={`${MAP_SLOTS.picture()} ${MAP_SLOTS.top()}`} viewBox={pen.viewBox}>
            {over(pen)}
          </svg>
          <canvas
            aria-hidden="true"
            class={`${MAP_SLOTS.canvas()} ${MAP_SLOTS.top()}`}
            data-home-map-top=""
          />
        </>
      );
    });
  };
  return (
    <>
      {picture()}
      <canvas aria-hidden="true" class={MAP_SLOTS.canvas()} data-home-map-canvas="" />
      {props.children}
      {top()}
    </>
  );
};
