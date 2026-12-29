import { startDrawing, stopDrawing, wakeDrawing } from "../../effects/loop.ts";
import { controlIn } from "../../gestures/touch.ts";
import { clearCanvas } from "../canvas.ts";
import { createMapCamera } from "./camera.ts";
import { createKeptPictures } from "./kept-pictures.ts";
import { createMapColors } from "./look.ts";
import { createMapParts } from "./parts.ts";
import type { HomeMapController, HomeMapLook, HomeMapOptions } from "./types.ts";
import { HOME_MAP_MATRIX, homeMapPart } from "./view.ts";
import type { HomeMapPlace } from "./view.ts";

/** What there is to do without a canvas: the picture of the page stays, and its buttons work. */
const NOTHING: HomeMapController = { update() {}, wake() {}, destroy() {} };

/**
 * Shows a home and its garden from one side, for parts that show something in them: a robot, water. Where things are follows from the plan
 * alone, so the server puts them at the same places.
 */
export function attachHomeMap(root: HTMLElement, options: HomeMapOptions): HomeMapController {
  const { plan } = options;
  const canvas = root.querySelector<HTMLCanvasElement>("[data-home-map-canvas]")!;
  const context = canvas.getContext("2d");
  if (!context) return NOTHING;
  const topContext = root.querySelector<HTMLCanvasElement>("[data-home-map-top]")?.getContext("2d");

  /** What the app wants to see now. */
  const wantedPlace = (): HomeMapPlace => options.place ?? (plan.garden ? "garden" : "home");
  const camera = createMapCamera(plan, wantedPlace());
  const pictures = createKeptPictures(root.ownerDocument, plan);
  const placeParts = createMapParts(root, plan);
  const readColors = createMapColors(root, canvas);
  const size = { width: 0, height: 0 };

  /** Lets the pen draw on the ground, or `z` above it, for as long as `paint` runs. */
  const onFloor: HomeMapLook["onFloor"] = (pen, paint, z = 0) => {
    const [a, b, c, d] = HOME_MAP_MATRIX;
    const { scale, at } = camera;
    pen.save();
    pen.transform(a * scale, b * scale, c * scale, d * scale, ...at(0, 0, z));
    paint();
    pen.restore();
  };

  let look: HomeMapLook | undefined;
  let lastColors = "";

  /** Reads the colors of the page. Without a change everything stays as it is. */
  function readLook(): void {
    const colors = readColors();
    const all = JSON.stringify(colors);
    if (all === lastColors) return;
    lastColors = all;
    look = { ...colors, one: 1, share: 0, scale: 1, width: 0, height: 0, at: camera.at, onFloor };
    pictures.recolor(colors);
  }

  /** Draws one picture. Returns whether another one has to follow. */
  function draw(delta: number): boolean {
    const { width, height } = size;
    if (!width || !height || !look) return false;
    const isBusy = options.step?.(delta) === true;
    camera.aim();
    const { scale, share } = camera;
    const now = Object.assign(look, { one: 1 / scale, share, scale, width, height });
    pictures.draw(camera, width, height);
    clearCanvas(context!, width, height);
    context!.drawImage(pictures.ground, 0, 0, width, height);
    if (options.under) onFloor(context!, () => options.under!(context!, now));
    context!.drawImage(pictures.things, 0, 0, width, height);
    drawOver(now);
    placeParts(camera, width, height);
    // From here on the canvas shows what the picture of the server showed.
    root.dataset.live ??= "";
    return isBusy || camera.isMoving;
  }

  /** Lets the app draw over everything, on the second canvas when there is one. */
  function drawOver(now: HomeMapLook): void {
    if (!options.over) return;
    const pen = topContext ?? context!;
    if (topContext) clearCanvas(topContext, now.width, now.height);
    pen.save();
    options.over(pen, now);
    pen.restore();
  }

  /** Finds the room or the zone that was pressed. A page may be zoomed by a transform, so the place is taken as a share. */
  function onClick(event: MouseEvent): void {
    if (!options.onPress || controlIn(event.target, root)) return;
    const box = canvas.getBoundingClientRect();
    const right = (event.clientX - box.left) / box.width - 0.5;
    const down = (event.clientY - box.top) / box.height - 0.5;
    const id = homeMapPart(plan, camera.place, ...camera.groundAt(right, down));
    if (id !== undefined) options.onPress(id, event);
  }

  /** Asks for another picture of the map. */
  const wake = (): void => wakeDrawing(canvas);
  startDrawing(canvas, {
    interval: 0,
    draw,
    resize(width, height) {
      Object.assign(size, { width, height });
      camera.resize(width, height);
    },
    recheck: readLook,
  });
  readLook();
  root.addEventListener("click", onClick);

  const controller: HomeMapController = {
    wake,
    update() {
      camera.goTo(wantedPlace());
      wake();
    },
    destroy() {
      root.removeEventListener("click", onClick);
      camera.stop();
      stopDrawing(canvas);
    },
  };
  return controller;
}
