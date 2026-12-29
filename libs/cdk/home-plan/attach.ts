import { drawingOf, startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import type { SpringValue } from "../gestures/index.tsx";
import { clearCanvas } from "./canvas.ts";
import { homeDevices } from "./devices.ts";
import type { HomeDevice } from "./devices.ts";
import { idsOf } from "./keep-by-id.ts";
import { createHomeLook } from "./look.ts";
import { createHomePainter } from "./painter/painter.ts";
import type { HomeMoment } from "./painter/types.ts";
import { watchParts } from "./placing.ts";
import { createPlanParts } from "./plan-parts.ts";
import type { HomePlanShape } from "./plan.ts";
import { createRoomSprings } from "./room-springs.ts";
import { attachHomeTurn } from "./turn.ts";
import type { HomePlanController, HomePlanOptions } from "./types.ts";
import { createHomeValues } from "./values.ts";

/** What there is to do without a canvas: the picture of the page stays, and its buttons work. */
const NOTHING: HomePlanController = { update() {}, setPlan() {}, turnBy() {}, destroy() {} };

/**
 * Shows a home on the canvas in `root`, with the light its lamps really give. It never decides anything: rooms, devices and the view are
 * the app's. It shows where they are and calls back.
 */
export function attachHomePlan(root: HTMLElement, options: HomePlanOptions): HomePlanController {
  const view = root.ownerDocument.defaultView!;
  const canvas = root.querySelector<HTMLCanvasElement>("[data-home-plan-canvas]");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return NOTHING;

  /* The home that is shown ------------------------------------------------------------------------ */

  let { plan } = options;
  let painter = createHomePainter(plan, root.ownerDocument);
  let devices: HomeDevice[] = [];
  let isGone = false;

  /** Asks for another picture of the home. */
  const wake = (): void => wakeDrawing(canvas);
  const values = createHomeValues(options);
  const look = createHomeLook(root, canvas);
  const turning = attachHomeTurn(root, options, { shouldStand: () => !!options.is3d, wake });
  const rooms = createRoomSprings(options.room);
  const parts = createPlanParts(root);
  /** Everything that swings, to see whether it still moves. */
  const springs = (): SpringValue[] => [turning.stand, turning.turn, ...rooms.all(), ...values.springs()];

  /** Gives every room and device of the plan its values. */
  function takePlan(): void {
    devices = homeDevices(plan);
    rooms.take(idsOf(plan.rooms));
    values.take(plan, devices);
  }

  /* Pictures ------------------------------------------------------------------------------------- */

  const size = { width: 0, height: 0 };
  /** What the canvas shows by now, nothing before the first picture of a plan. */
  let shown: HomeMoment | undefined;
  let isResting = false;

  /** Everything that moves, as it is now. */
  const momentNow = (): HomeMoment => ({
    width: size.width,
    height: size.height,
    top: options.top ?? 0,
    stand: turning.stand.get(),
    yaw: turning.turn.get(),
    open: rooms.read(),
    ...values.now(),
    time: view.performance.now(),
  });

  /** Tells the page that from here on the canvas shows what the first picture of the server showed. */
  function goLive(): void {
    if (root.dataset.live !== undefined) return;
    root.dataset.live = "";
    root.dataset.view ??= "flat";
    parts.outline(plan, painter);
  }

  /** Draws one picture. Returns whether another one has to follow. */
  function draw(delta: number): boolean {
    if (!size.width || !size.height) return false;
    const isChanging = values.step(delta);
    const paint = look.now();
    const isBusy = isChanging || look.isChanging || springs().some((spring) => spring.isMoving);
    shown = momentNow();
    clearCanvas(context!, size.width, size.height);
    painter.draw(context!, shown, paint);
    parts.place(plan, devices, painter, shown);
    isResting = !isBusy;
    if (isResting) parts.outline(plan, painter);
    goLive();
    return isBusy;
  }

  /** Parts that came, went or moved while the home rests are put in their places without a new picture. */
  function onPartsChange(): void {
    parts.collect(plan);
    if (!shown) return;
    parts.place(plan, devices, painter, shown);
    if (isResting) parts.outline(plan, painter);
  }

  /* What the app asks for ------------------------------------------------------------------------- */

  /** Reads all options again and moves to them. */
  function update(): void {
    if (isGone) return;
    parts.collect(plan);
    values.update();
    rooms.goTo(options.room ?? undefined);
    turning.rise();
    if (drawingOf(canvas!)) look.read();
    wake();
  }

  /** Shows another plan. Until its first picture nobody knows where a point of it is. */
  function setPlan(next: HomePlanShape): void {
    if (isGone || next === plan) return;
    plan = next;
    painter = createHomePainter(plan, root.ownerDocument);
    shown = undefined;
    takePlan();
    update();
  }

  takePlan();
  startDrawing(canvas, {
    interval: 0,
    draw,
    resize: (width, height) => void Object.assign(size, { width, height }),
    recheck: look.read,
  });
  look.read();
  update();
  const stopWatching = watchParts(root, ["data-at", "data-height"], onPartsChange);

  const controller: HomePlanController = {
    update,
    setPlan,
    turnBy: turning.turnBy,
    destroy() {
      isGone = true;
      stopWatching();
      turning.destroy();
      for (const spring of springs()) spring.stop();
      stopDrawing(canvas);
    },
  };
  return controller;
}
