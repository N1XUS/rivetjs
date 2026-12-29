import { drawingOf, startDrawing, stopDrawing, wakeDrawing } from "../../effects/loop.ts";
import { clamp, directionOf } from "../../gestures/index.tsx";
import type { SpringValue } from "../../gestures/index.tsx";
import { layerColors } from "../layer/colors.ts";
import { createHomeLook } from "../look.ts";
import type { HomeMoment } from "../painter/types.ts";
import { watchParts } from "../placing.ts";
import type { HomeHouse, HomePlanShape } from "../plan.ts";
import { createHomeValues } from "../values.ts";
import { watchActiveThing } from "./active-thing.ts";
import { attachHouseCamera } from "./camera.ts";
import { attachFloorKeys, createRail } from "./floor-input.ts";
import type { FloorInputParts } from "./floor-input.ts";
import { createHouseLayers } from "./layers.ts";
import { readHouse } from "./model.ts";
import { createHouseOutline } from "./outline.ts";
import { createHouseParts } from "./parts.ts";
import { createHousePicture, dim } from "./picture.ts";
import type { HousePicture } from "./picture.ts";
import { placeParts } from "./place.ts";
import { poseFloors, topOf } from "./poses.ts";
import type { HomeHouseController, HomeHouseOptions } from "./types.ts";

/** Attributes that say where a part of the app belongs. */
const PART_ATTRIBUTES = ["data-at", "data-height", "data-floor", "data-layer"];

/** What there is to do without a canvas: the picture of the page stays, and its buttons work. */
const NOTHING: HomeHouseController = {
  update() {},
  setPlan() {},
  turnBy() {},
  wake() {},
  zoomBy() {},
  resetZoom() {},
  destroy() {},
};

/**
 * Does what `attachHomePlan` does for a home with floors, with drawings of the app or with zoom. One canvas shows the whole house: every
 * floor has a painter, one camera looks at all of them.
 */
export function attachHomeHouse(root: HTMLElement, options: HomeHouseOptions): HomeHouseController {
  const view = root.ownerDocument.defaultView!;
  const canvas = root.querySelector<HTMLCanvasElement>("[data-home-plan-canvas]");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return NOTHING;

  /* The house that is shown ----------------------------------------------------------------------- */

  let house = readHouse(options.plan, root.ownerDocument);
  let isGone = false;

  /** Asks for another picture of the house. */
  const wake = (): void => wakeDrawing(canvas);
  const values = createHomeValues(options);
  const look = createHomeLook(root, canvas);
  const colors = layerColors(canvas);
  const camera = attachHouseCamera(root, house, options, wake);
  const { motion, turning, closer } = camera;
  const layers = createHouseLayers(colors);
  const drawHouse = createHousePicture(context, colors);

  /** Doors and layers. While they move, rooms and things stay pressable. */
  const otherSprings = (): SpringValue[] => [...values.springs(), ...layers.runs.map(({ share }) => share)];

  /** Gives every device and layer of the house its values. */
  function takeHouse(): void {
    const { floors, devices } = house;
    const lamps = floors.flatMap((floor) => floor.lamps ?? []);
    const blinds = floors.flatMap((floor) => floor.blinds ?? []);
    const doors = floors.flatMap((floor) => floor.doors ?? []);
    values.take({ lamps, blinds, doors }, devices);
    takeLayers();
  }

  /** The things under the pointer and with the focus. */
  let activeKeys: readonly (string | undefined)[] = [];

  /** Takes the layers of the app. What is there before the first picture does not have to come. */
  function takeLayers(): void {
    layers.take(house, options.layers, !drawingOf(canvas!));
    // Whoever points at a thing goes on pointing at it.
    layers.activate(activeKeys);
  }

  /** Reads all colors of the page again, also those of the layers. */
  function readColors(): void {
    colors.forget();
    look.read();
  }

  /* Pictures -------------------------------------------------------------------------------------- */

  const size = { width: 0, height: 0 };
  let isRtl = false;
  /** What the canvas shows by now, nothing before the first picture of a house. */
  let shown: HousePicture | undefined;
  let isResting = false;

  /** Everything that moves, as it is now. */
  function momentNow(): HomeMoment {
    const moment: HomeMoment = {
      width: size.width,
      height: size.height,
      top: topOf(house, options.top),
      stand: turning.stand.get(),
      yaw: turning.turn.get(),
      open: motion.rooms.read(),
      ...values.now(),
      time: view.performance.now(),
      zoom: closer.now(),
    };
    dim(moment, layers.aside);
    return moment;
  }

  /** Everything that moves together with the place of every floor. */
  function pictureNow(): HousePicture {
    const [moment, floor, apart] = [momentNow(), motion.floor.get(), motion.apart.get()];
    const poses = poseFloors(house, { moment, floor, apart, isRtl });
    layers.setStorey(poses.storey);
    return { house, moment, poses: poses.floors, floor, apart };
  }

  /** Puts all parts where the canvas shows their places. */
  function place(picture: HousePicture): void {
    placeParts(picture, { parts, layers, isRtl });
    rail.place(picture);
    if (isResting) outline.draw(house, layers, clamp(picture.moment.stand, 0, 1));
    else outline.hide();
  }

  /** Draws one picture. Returns whether another one has to follow. */
  function step(delta: number): boolean {
    const isMoving = camera.isMoving();
    const isChanging = values.step(delta);
    const paint = look.now();
    const isFlowing = layers.step(delta, paint.dark > 0.5);
    shown = pictureNow();
    drawHouse(shown, layers, paint);
    isResting = !isMoving;
    place(shown);
    if (root.dataset.live === undefined) {
      // From here on the canvas shows what the first picture of the server showed.
      root.dataset.live = "";
      root.dataset.view ??= "flat";
    }
    return (
      isMoving ||
      isChanging ||
      isFlowing ||
      look.isChanging ||
      otherSprings().some((spring) => spring.isMoving)
    );
  }

  /** Draws one picture. With layers the app may notice what they read while it is drawn. */
  function draw(delta: number): boolean {
    if (!size.width || !size.height) return false;
    if (!layers.runs.length || !options.track) return step(delta);
    let isBusy = false;
    options.track(() => void (isBusy = step(delta)));
    return isBusy;
  }

  /* Parts over the canvas ------------------------------------------------------------------------- */

  const parts = createHouseParts(root, () => {
    if (shown && isResting) place(shown);
  });
  const outline = createHouseOutline(parts);
  const input: FloorInputParts = { options, motion, house: () => house, wake, update };
  const rail = createRail(root, input);

  /** Lights up the things under the pointer and with the focus. */
  function activate(keys: readonly (string | undefined)[]): void {
    activeKeys = keys;
    if (layers.activate(keys)) wake();
  }

  /** Finds all parts and the button of the floors again. */
  function collect(): void {
    parts.collect(house);
    rail.collect();
  }

  /** Parts that came, went or moved while the home rests are put in their places without a new picture. */
  function onPartsChange(): void {
    collect();
    if (shown) place(shown);
  }

  /* What the app asks for ------------------------------------------------------------------------- */

  /** Reads all options again and moves to them. */
  function update(): void {
    if (isGone) return;
    if (layers.areOther(options.layers)) takeLayers();
    collect();
    values.update();
    layers.follow();
    if (motion.hasOtherView()) closer.reset();
    motion.follow();
    turning.rise();
    if (drawingOf(canvas!)) look.read();
    isRtl = directionOf(root) < 0;
    layers.notice();
    wake();
  }

  /** Shows another home. Until its first picture nobody knows where a point of it is. */
  function setPlan(next: HomePlanShape | HomeHouse): void {
    if (isGone || next === house.plan) return;
    house = readHouse(next, root.ownerDocument);
    shown = undefined;
    motion.take(house);
    takeHouse();
    update();
  }

  takeHouse();
  startDrawing(canvas, {
    interval: 0,
    draw,
    resize: (width, height) => void Object.assign(size, { width, height }),
    recheck: readColors,
  });
  look.read();
  update();
  const stopWatching = watchParts(root, PART_ATTRIBUTES, onPartsChange);
  const stopFloorKeys = attachFloorKeys(root, input);
  const stopWatchingThings = watchActiveThing(root, activate);

  const controller: HomeHouseController = {
    update,
    setPlan,
    wake() {
      layers.notice();
      wake();
    },
    turnBy: turning.turnBy,
    zoomBy: (factor) => closer.by(factor),
    resetZoom: closer.reset,
    destroy() {
      isGone = true;
      stopWatching();
      parts.destroy();
      rail.destroy();
      camera.destroy();
      stopFloorKeys();
      stopWatchingThings();
      for (const spring of otherSprings()) spring.stop();
      stopDrawing(canvas);
    },
  };
  return controller;
}
