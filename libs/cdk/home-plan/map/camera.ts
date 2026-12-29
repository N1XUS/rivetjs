import { springValue } from "../../gestures/spring.ts";
import { clamp } from "../../gestures/utils.ts";
import type { HomePlanShape, Point } from "../plan.ts";
import { fitView, homeMapView, lay, unlay } from "./view.ts";
import type { HomeMapPlace, HomeMapView } from "./view.ts";

const MOVE = { stiffness: 90, damping: 19 };

/** The camera of a map. It does not turn: it only goes from the home to the whole ground and back. */
export interface MapCamera {
  /** What it looks at, or goes to. */
  readonly place: HomeMapPlace;
  /** Whether it is on its way from one place to the other. */
  readonly isMoving: boolean;
  /** How much of the garden is there: 0 only the home, 1 the garden with it. */
  readonly share: number;
  /** Pixels for one unit of the plan. */
  readonly scale: number;
  /** The point of the plan in the middle of the picture. */
  readonly middle: Point;
  /** Takes the size of the picture, in CSS pixels. */
  resize(width: number, height: number): void;
  /** Goes to a place, unless it is there already. */
  goTo(place: HomeMapPlace): void;
  /** Works out everything above for this moment. */
  aim(): void;
  /** Finds the pixel of a point of the plan, as of the last `aim`. */
  at(x: number, y: number, z?: number): [number, number];
  /** Finds the pixel of a point as it is when the camera rests at a place, from the middle of the picture. */
  restAt(place: HomeMapPlace, x: number, y: number, z?: number): [number, number];
  /** Finds the point of the ground at a place in the picture, given as shares from its middle. */
  groundAt(right: number, down: number): Point;
  /** Stops the camera where it is. */
  stop(): void;
}

/** Creates the camera of a map, which rests at its first place. */
export function createMapCamera(plan: HomePlanShape, first: HomeMapPlace): MapCamera {
  const views: Record<HomeMapPlace, HomeMapView> = {
    home: homeMapView(plan, "home"),
    garden: homeMapView(plan, "garden"),
  };
  const way = springValue(Number(first === "garden"), { precision: 0.004 });
  const now = { place: first, share: 0, scale: 1, middle: [0, 0] as Point, width: 0, height: 0 };
  /** Pixels per unit when the camera rests at a place. */
  const fit = (view: HomeMapView): number => fitView(view, now.width, now.height);

  const camera: MapCamera = {
    get place() {
      return now.place;
    },
    get isMoving() {
      return way.isMoving;
    },
    get share() {
      return now.share;
    },
    get scale() {
      return now.scale;
    },
    get middle() {
      return now.middle;
    },
    resize: (width, height) => void Object.assign(now, { width, height }),
    goTo(place) {
      if (place === now.place) return;
      now.place = place;
      way.to(Number(place === "garden"), MOVE);
    },
    aim() {
      const { home, garden } = views;
      const share = clamp(way.get(), 0, 1);
      now.share = share;
      now.scale = Math.exp(Math.log(fit(home)) * (1 - share) + Math.log(fit(garden)) * share);
      now.middle = [home.x + (garden.x - home.x) * share, home.y + (garden.y - home.y) * share];
    },
    at(x, y, z = 0) {
      const [u, v] = lay(x - now.middle[0], y - now.middle[1], z);
      return [now.width / 2 + u * now.scale, now.height / 2 + v * now.scale];
    },
    restAt(place, x, y, z = 0) {
      const view = views[place];
      const [u, v] = lay(x - view.x, y - view.y, z);
      return [u * fit(view), v * fit(view)];
    },
    groundAt(right, down) {
      const [x, y] = unlay(right * (now.width / now.scale), down * (now.height / now.scale));
      return [x + now.middle[0], y + now.middle[1]];
    },
    stop: () => way.stop(),
  };
  return camera;
}
