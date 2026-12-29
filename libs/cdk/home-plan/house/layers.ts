import { clamp, reducesMotion, springValue } from "../../gestures/index.tsx";
import type { SpringValue } from "../../gestures/index.tsx";
import { createLayerBrush } from "../layer/brush.ts";
import type { LayerState } from "../layer/brush.ts";
import type { LayerColors } from "../layer/colors.ts";
import type { HomeLayer, HomeLayerBrush, HomeThing } from "../layer/types.ts";
import { OUTER } from "../painter/camera.ts";
import type { HomeAdded } from "../painter/types.ts";
import { levelOfFloor } from "./model.ts";
import type { HouseModel } from "./model.ts";

const COME = { stiffness: 58, damping: 15 };
/** With reduced motion a layer gets one step as long as this, in seconds. */
const LONG_STEP = 60;

/** A layer with how much of it is there. */
export interface LayerRun {
  /** The drawing as the app gave it. */
  readonly layer: HomeLayer;
  /** Lets the layer come and go, 0 to 1. */
  readonly share: SpringValue;
  /** Where `share` was sent the last time. */
  goal: number;
  /** What the drawing on the floor is told. */
  readonly state: LayerState;
}

/** A thing of a layer with the floor it stands on. */
interface ThingRun {
  /** The thing as the app gave it. */
  readonly thing: HomeThing;
  /** The layer it belongs to and comes with. */
  readonly run: LayerRun;
  /** The number of its floor, 0 for the lowest one. */
  readonly level: number;
  /** What its drawing is told. */
  readonly state: LayerState;
}

/** The layers of the app, on their way in and out. */
export interface HouseLayers {
  /** All layers in the order of the app. */
  readonly runs: readonly LayerRun[];
  /** The things of every layer. */
  readonly things: readonly (readonly ThingRun[])[];
  /** How far furniture and lamps have made room for a layer that is alone. */
  readonly aside: number;
  /** Takes the layers of the app and gives their things to the painters. `isFirst`: what is there now stands at once. */
  take(house: HouseModel, layers: readonly HomeLayer[] | undefined, isFirst: boolean): void;
  /** Whether these are other layers than the last time. */
  areOther(layers: readonly HomeLayer[] | undefined): boolean;
  /** Lets every layer come or go as the app says now. */
  follow(): void;
  /** Notes that something of the app has changed: with reduced motion layers get another step. */
  notice(): void;
  /** Runs the layers before a picture. Returns whether one of them has more to come. */
  step(delta: number, isDark: boolean): boolean;
  /** Tells all drawings how high the next floor lies. */
  setStorey(storey: number): void;
  /** Makes the things with these keys the active ones. Returns whether something has changed. */
  activate(keys: readonly (string | undefined)[]): boolean;
}

/** The value of `data-home-plan-thing` for a thing: the number of its layer, then its own. */
export const thingKey = (layer: number, thing: number): string => `${layer}:${thing}`;

/** What a drawing is told before its first picture. */
const createState = (): LayerState => ({ isDark: false, storey: OUTER, share: 0, isActive: false });

/** Where a layer should be: 1 is there, 0 is gone. */
const goalOf = (layer: HomeLayer): number => Number(layer.isShown?.() ?? true);

/** Starts a layer. What is there from the beginning stands; what is added later comes. */
function createRun(layer: HomeLayer, isFirst: boolean): LayerRun {
  const goal = isFirst ? goalOf(layer) : 0;
  return { layer, goal, share: springValue(goal, { precision: 0.004 }), state: createState() };
}

/** Finds the floor of a thing: that of its room, else the one it names. */
function placeThing(house: HouseModel, thing: HomeThing, run: LayerRun): ThingRun {
  const own = thing.room === undefined ? levelOfFloor(house, thing.floor) : house.levelOfRoom[thing.room];
  return { thing, run, level: own ?? 0, state: createState() };
}

/** Creates the layers of a house. There are none before the first `take`. */
export function createHouseLayers(colors: LayerColors): HouseLayers {
  let given: readonly HomeLayer[] | undefined;
  let runs: LayerRun[] = [];
  let things: ThingRun[][] = [];
  let aside = 0;
  let hasNews = true;

  const layers: HouseLayers = {
    get runs() {
      return runs;
    },
    get things() {
      return things;
    },
    get aside() {
      return aside;
    },
    areOther: (layers) => layers !== given,
    take(house, layers, isFirst) {
      given = layers;
      const known = new Map(runs.map((run) => [run.layer, run]));
      runs = (layers ?? []).map((layer) => {
        const run = known.get(layer) ?? createRun(layer, isFirst);
        known.delete(layer);
        return run;
      });
      for (const { share } of known.values()) share.stop();
      things = runs.map((run) => (run.layer.things ?? []).map((thing) => placeThing(house, thing, run)));
      const all = things.flat();
      house.painters.forEach((painter, i) => {
        painter.add(all.filter(({ level }) => level === i).map((one) => toAdded(one, colors)));
      });
    },
    follow() {
      for (const run of runs) {
        const goal = goalOf(run.layer);
        if (goal !== run.goal) run.share.to((run.goal = goal), COME);
      }
    },
    notice() {
      hasNews = true;
    },
    step(delta, isDark) {
      const isStill = reducesMotion();
      let isBusy = false;
      aside = 0;
      for (const { layer, share, state } of runs) {
        state.share = clamp(share.get(), 0, 1);
        state.isDark = isDark;
        if (layer.isAlone) aside = Math.max(aside, state.share);
        if (!layer.frame || state.share <= 0.004) continue;
        if (!isStill) isBusy = layer.frame(delta) || isBusy;
        else if (hasNews) layer.frame(LONG_STEP);
      }
      hasNews = false;
      return isBusy;
    },
    setStorey(storey) {
      for (const { state } of runs) state.storey = storey;
    },
    activate(keys) {
      let hasChanged = false;
      things.forEach((list, i) => {
        list.forEach(({ state }, k) => {
          const isActive = keys.includes(thingKey(i, k));
          if (state.isActive === isActive) return;
          state.isActive = isActive;
          hasChanged = true;
        });
      });
      return hasChanged;
    },
  };
  return layers;
}

/** Turns a thing of a layer into one a painter sorts among walls and furniture. */
function toAdded({ thing, run, state }: ThingRun, colors: LayerColors): HomeAdded {
  let brush: HomeLayerBrush | undefined;
  return {
    ground: thing.box,
    rooms: thing.room === undefined ? undefined : [thing.room],
    /** Draws the thing as much as its layer is there. */
    draw(raw) {
      const share = clamp(run.share.get(), 0, 1);
      if (share < 0.004) return;
      state.share = share;
      state.isDark = run.state.isDark;
      state.storey = run.state.storey;
      raw.pen.save();
      raw.pen.globalAlpha *= share;
      thing.draw((brush ??= createLayerBrush(raw, state, colors, false)));
      raw.pen.restore();
    },
  };
}
