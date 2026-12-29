import { attachHomePlan } from "@rivetjs/cdk/home-plan";
import type { HomeHouse, HomePlanController, HomePlanOptions, HomePlanShape } from "@rivetjs/cdk/home-plan";
import type { HomeHouseController, HomeHouseOptions } from "@rivetjs/cdk/home-plan/house";

/** Everything the canvas follows from, as it was when it changed last. */
export type WantedPicture = Pick<
  HomeHouseOptions,
  "daylight" | "floor" | "is3d" | "isWhole" | "isZoomable" | "layers" | "room" | "states" | "top"
>;

/** What is looked at in the first picture, before anything was pressed. */
export type FirstPicture = Pick<WantedPicture, "floor" | "isWhole" | "room">;

/** What the canvas reports: a finger or a key went somewhere. */
type EngineEvents = Pick<HomeHouseOptions, "onFloor" | "onRoom" | "onWhole" | "onZoom">;

/** The canvas of a home. It has none until the home came into view, then every call below does nothing. */
export interface HomeEngine {
  /** Shows a plan as it is wanted. `isLarge` takes the canvas for floors, layers and zoom, which is loaded first. */
  show: (
    element: HTMLElement,
    plan: HomePlanShape | HomeHouse,
    wanted: WantedPicture,
    isLarge: boolean,
  ) => void;
  /** Turns the standing home by some degrees. */
  turnBy: (degrees: number) => void;
  /** Goes closer with a factor above 1, farther with one below. */
  zoomBy: (factor: number) => void;
  /** Goes back to the whole picture. */
  resetZoom: () => void;
  /** Draws the layers of the app again. */
  redraw: () => void;
  /** Stops everything, also a canvas that is still being loaded. */
  destroy: () => void;
}

/**
 * Creates the canvas of a home, one of two kinds. The large one costs other homes nothing. A press may come before the canvas is there:
 * it starts from the first picture and goes from there, as it does later.
 */
export function createHomeEngine(events: EngineEvents, first: FirstPicture): HomeEngine {
  let home: (HomePlanController & Partial<HomeHouseController>) | undefined;
  let hasLarge = false;
  let isGone = false;
  let drawn: HomePlanShape | HomeHouse | undefined;
  let latest: WantedPicture;
  /** Whether the canvas has taken over from the first picture. */
  let hasStarted = false;
  /** Whether something else was asked for before the canvas was there. Nobody should wait for the home to stand up then. */
  let isAsked = false;

  /** Asked again for every picture. */
  const options: HomeHouseOptions = {
    ...events,
    get plan() {
      return drawn!;
    },
    get standDelay() {
      return isAsked ? 0 : undefined;
    },
    get states() {
      return latest.states;
    },
    get room() {
      return latest.room;
    },
    get is3d() {
      return latest.is3d;
    },
    get top() {
      return latest.top;
    },
    get daylight() {
      return latest.daylight;
    },
    get floor() {
      return latest.floor;
    },
    get isWhole() {
      return latest.isWhole;
    },
    get layers() {
      return latest.layers;
    },
    get isZoomable() {
      return latest.isZoomable;
    },
  };

  /** Creates a canvas. The one that takes over from the first picture shows that one, then goes to what is wanted by now. */
  function start<Controller extends HomePlanController>(create: () => Controller): Controller {
    if (hasStarted) return create();
    hasStarted = true;
    const wanted = latest;
    isAsked = first.room !== wanted.room || first.floor !== wanted.floor || first.isWhole !== wanted.isWhole;
    latest = { ...wanted, ...first };
    const created = create();
    latest = wanted;
    if (isAsked) created.update();
    return created;
  }

  /** Puts a canvas of the right kind in place of the one there was. */
  function attach(element: HTMLElement, isLarge: boolean): void {
    home?.destroy();
    home = undefined;
    hasLarge = isLarge;
    if (!isLarge) {
      home = start(() => attachHomePlan(element, options as HomePlanOptions));
      return;
    }
    void import("./house-engine.ts").then(({ attachHouse }) => {
      if (!isGone && !home && hasLarge) home = start(() => attachHouse(element, options));
    });
  }

  const engine: HomeEngine = {
    show(element, plan, wanted, isLarge) {
      latest = wanted;
      const isSamePlan = drawn === plan;
      drawn = plan;
      if (!home || isLarge !== hasLarge) attach(element, isLarge);
      else if (isSamePlan) home.update();
      else home.setPlan(plan as HomePlanShape);
    },
    turnBy: (degrees) => home?.turnBy(degrees),
    zoomBy: (factor) => home?.zoomBy?.(factor),
    resetZoom: () => home?.resetZoom?.(),
    redraw: () => home?.wake?.(),
    destroy() {
      isGone = true;
      home?.destroy();
    },
  };
  return engine;
}
