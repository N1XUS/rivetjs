import { clearCanvas } from "../canvas.ts";
import { createGarden } from "../garden/garden.ts";
import { idsOf } from "../keep-by-id.ts";
import { createHomePainter } from "../painter/painter.ts";
import type { HomeMoment } from "../painter/types.ts";
import type { HomePlanShape } from "../plan.ts";
import type { MapCamera } from "./camera.ts";
import type { MapColors } from "./look.ts";
import { FLAT, TALLNESS, YAW } from "./view.ts";

/** The two pictures of a map that stay from frame to frame. What moves is drawn between them and over them. */
export interface KeptPictures {
  /** The ground with all that lies on it. */
  readonly ground: HTMLCanvasElement;
  /** All that stands: walls, furniture, trees. */
  readonly things: HTMLCanvasElement;
  /** Takes other colors for the next picture. */
  recolor(colors: MapColors): void;
  /** Draws both again, but only when size, colors or view have changed. */
  draw(camera: MapCamera, width: number, height: number): void;
}

/** A map shows ways, not lamps: doors stand open, windows are clear. */
const withoutDevices = (plan: HomePlanShape): HomePlanShape => ({
  ...plan,
  lamps: [],
  blinds: [],
  windows: [...(plan.windows ?? []), ...(plan.blinds ?? []).flatMap((blind) => blind.windows)],
});

/** Creates the kept pictures of a plan with its garden. */
export function createKeptPictures(page: Document, plan: HomePlanShape): KeptPictures {
  const garden = createGarden(plan);
  const painter = createHomePainter(withoutDevices(plan), page, garden);
  const doorIds = idsOf(plan.doors);
  const doors = Object.fromEntries(doorIds.map((id) => [id, 2.9]));
  const marks = Object.fromEntries(doorIds.map((id) => [id, { share: 0, isAsked: false, isLost: false }]));
  const [ground, things] = [page.createElement("canvas"), page.createElement("canvas")];
  const pens = [ground.getContext("2d")!, things.getContext("2d")!] as const;
  let colors: MapColors | undefined;
  let drawn = "";

  /** Everything the painter needs to know for a map. */
  const momentOf = ({ middle, scale, share }: MapCamera, width: number, height: number): HomeMoment => ({
    width,
    height,
    top: 0,
    stand: 1,
    yaw: YAW,
    open: {},
    doors,
    blinds: {},
    lamps: {},
    marks,
    daylight: 0,
    time: 0,
    camera: { x: middle[0], y: middle[1], scale, tilt: Math.acos(FLAT) },
    tallness: TALLNESS,
    addition: share,
  });

  const pictures: KeptPictures = {
    ground,
    things,
    recolor(next) {
      colors = next;
      if (garden) garden.paint = next.garden;
      drawn = "";
    },
    draw(camera, width, height) {
      const density = page.defaultView!.devicePixelRatio;
      const wanted = [width, height, density, camera.share.toFixed(4)].join();
      if (wanted === drawn) return;
      drawn = wanted;
      for (const pen of pens) clearCanvas(pen, width, height);
      painter.ground(pens[0], momentOf(camera, width, height), colors!.home);
      painter.things(pens[1]);
    },
  };
  return pictures;
}
