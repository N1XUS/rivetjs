// `attachHomeMap`: a home and its garden from one side, for parts that show something in them: a robot, water. It keeps the ground and all
// that stands as two pictures and draws them again only when size, colors or view change; what moves is drawn between and over them.
// - The view does not turn. `home` shows the rooms, `garden` the whole ground, and one camera goes from one to the other.
// - Where things are follows from the plan alone, so the server puts them at the same places.
import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { isDarkSurface, readColor } from "../effects/palette.ts";
import { clamp } from "../gestures/utils.ts";
import { springValue } from "../gestures/spring.ts";
import type { Rgb } from "../light-tone/tone.ts";
import { homePaint, isDark as isDarkColor, type Paint } from "./colors.ts";
import { createHomePainter, type HomeMoment } from "./draw.ts";
import { createGarden, gardenPaint, type GardenPaint } from "./garden.ts";
import { homeBounds, isIn, type HomePlanShape, type Point } from "./plan.ts";

export type HomeMapPlace = "home" | "garden";

const YAW = (-18 * Math.PI) / 180;
const COS = Math.cos(YAW);
const SIN = Math.sin(YAW);
/** Of the ground and of heights, seen from this side. */
const FLAT = 0.66;
const UP = Math.sqrt(1 - FLAT * FLAT);
/** Walls are low, so that the rooms behind them can be seen. */
const TALLNESS = 0.62;
const WALL_TOP = 42 * TALLNESS;

export interface HomeMapView {
  /** The point of the plan in the middle, and the size at one pixel per unit. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What is seen of a plan: everything that belongs to the place, with all that stands on it. */
export function homeMapView(plan: HomePlanShape, place: HomeMapPlace): HomeMapView {
  const { garden } = plan;
  const corners: (readonly [number, number, number])[] = [];
  const add = ([a, b, c, d]: readonly number[], z: number): void => {
    for (const x of [a!, c!]) for (const y of [b!, d!]) corners.push([x, y, z]);
  };
  add(homeBounds(plan), -6);
  // The walls at the front are low.
  const [a, b, c, d] = homeBounds(plan);
  corners.push([a, b, WALL_TOP], [c, b, WALL_TOP], [c, d, 4]);
  let sides: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  const reach = (u: number, v: number, size = 0): void => {
    sides = [Math.min(sides[0], u - size), Math.min(sides[1], v - size), Math.max(sides[2], u + size), Math.max(sides[3], v + size)];
  };
  if (place === "garden" && garden) {
    add(garden.lot, 0);
    add(garden.lot, -9);
    for (const { at, size } of garden.trees ?? []) reach(...lay(...at, size * 1.55), size);
  }
  for (const corner of corners) reach(...lay(...corner));
  const [u, v] = [(sides[0] + sides[2]) / 2, (sides[1] + sides[3]) / 2 / FLAT];
  return { x: u * COS + v * SIN, y: v * COS - u * SIN, width: sides[2] - sides[0] + 4, height: sides[3] - sides[1] + 4 };
}

/** A point of the plan as it is seen, at one pixel per unit. */
const lay = (x: number, y: number, z = 0): [number, number] => [x * COS - y * SIN, (x * SIN + y * COS) * FLAT - z * UP];

/** The wider and the taller of the views a map goes between: its picture has this shape. */
export const homeMapShape = (plan: HomePlanShape, places: readonly HomeMapPlace[]): number =>
  Math.min(...places.map((place) => homeMapView(plan, place)).map(({ width, height }) => width / height));

/** Where a point is in a picture of the shape `aspect` (width divided by height), as shares of its width and height. */
export function homeMapPoint(plan: HomePlanShape, place: HomeMapPlace, aspect: number, x: number, y: number, z = 0): Point {
  const view = homeMapView(plan, place);
  const scale = Math.min(aspect / view.width, 1 / view.height);
  const [u, v] = lay(x - view.x, y - view.y, z);
  return [0.5 + (u * scale) / aspect, 0.5 + v * scale];
}

/** A matrix for an SVG group or a CSS transform: what is inside lies on the ground, in units of the plan. */
export const HOME_MAP_MATRIX: readonly [number, number, number, number, number, number] = [COS, SIN * FLAT, -SIN, COS * FLAT, 0, 0];
/** How far up a height of one unit is seen. */
export const HOME_MAP_UP: number = UP;

/** What the drawings of a part get. */
export interface HomeMapLook {
  isDark: boolean;
  home: Paint;
  garden: GardenPaint;
  accent: Rgb;
  lost: Rgb;
  /** One pixel in units of the plan. */
  one: number;
  /** 0: only the home, 1: the garden with it. */
  share: number;
  /** Pixels per unit. */
  scale: number;
  width: number;
  height: number;
  at(x: number, y: number, z?: number): [number, number];
  /** Draws on the ground, or `z` above it, in units of the plan. */
  onFloor(context: CanvasRenderingContext2D, paint: () => void, z?: number): void;
}

export interface HomeMapOptions {
  /** Read once. */
  readonly plan: HomePlanShape;
  /** @default "garden" when the plan has one */
  readonly place?: HomeMapPlace | undefined;
  /** Before every picture. `true` while something moves. */
  step?(delta: number): boolean;
  /** On the ground, under all that stands. Units of the plan. */
  under?(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  /** Over everything, in pixels. On `[data-home-map-top]` when there is one: a second canvas that lies over the buttons as well. */
  over?(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  /** The ground of a room or a zone was pressed. */
  onPress?(id: string, event: MouseEvent): void;
}

export interface HomeMapController {
  /** Reads the options again and moves to them. */
  update(): void;
  /** Something of yours changed: draw. */
  wake(): void;
  destroy(): void;
}

const MOVE = { stiffness: 90, damping: 19 };

/** Room or zone at a point. The home stands on its garden. */
export function homeMapPart(plan: HomePlanShape, place: HomeMapPlace, x: number, y: number): string | undefined {
  const parts = place === "home" ? plan.rooms : (plan.garden?.zones ?? []);
  return parts.find(({ box }) => isIn(box, x, y))?.id;
}

export function attachHomeMap(root: HTMLElement, options: HomeMapOptions): HomeMapController {
  const { plan } = options;
  const page = root.ownerDocument;
  const view = page.defaultView!;
  const canvas = root.querySelector<HTMLCanvasElement>("[data-home-map-canvas]")!;
  const context = canvas.getContext("2d");
  // Without a canvas the picture of the page stays, and its buttons work.
  if (!context) return { update() {}, wake() {}, destroy() {} };
  const garden = createGarden(plan);
  const top = root.querySelector<HTMLCanvasElement>("[data-home-map-top]");
  const topPen = top?.getContext("2d");
  // A map shows ways, not lamps: doors stand open, windows are clear.
  const painter = createHomePainter(
    { ...plan, lamps: [], blinds: [], windows: [...(plan.windows ?? []), ...(plan.blinds ?? []).flatMap((blind) => blind.windows)] },
    page,
    garden,
  );
  const doors = Object.fromEntries((plan.doors ?? []).map(({ id }) => [id, 2.9]));
  const marks = Object.fromEntries((plan.doors ?? []).map(({ id }) => [id, { share: 0, isAsked: false, isLost: false }]));
  const views = { home: homeMapView(plan, "home"), garden: homeMapView(plan, "garden") };
  const placeNow = (): HomeMapPlace => options.place ?? (plan.garden ? "garden" : "home");
  let goal = placeNow();
  const camera = springValue(Number(goal === "garden"), { precision: 0.004 });
  const wake = (): void => wakeDrawing(canvas);

  let width = 0;
  let height = 0;
  let share = 0;
  let scale = 1;
  let middle: Point = [0, 0];
  const fit = ({ width: w, height: h }: HomeMapView): number => Math.min(width / w, height / h);
  const aim = (): void => {
    share = clamp(camera.get(), 0, 1);
    const { home, garden: all } = views;
    scale = Math.exp(Math.log(fit(home)) * (1 - share) + Math.log(fit(all)) * share);
    middle = [home.x + (all.x - home.x) * share, home.y + (all.y - home.y) * share];
  };
  const at = (x: number, y: number, z = 0): [number, number] => {
    const [u, v] = lay(x - middle[0], y - middle[1], z);
    return [width / 2 + u * scale, height / 2 + v * scale];
  };

  /* Colors */
  let look: HomeMapLook | undefined;
  let last = "";
  const colorOf = (name: string): Rgb | undefined => {
    const variable = `--home-plan-${name}`;
    if (!view.getComputedStyle(root).getPropertyValue(variable).trim()) return undefined;
    canvas.style.color = `var(${variable})`;
    const color = readColor(view.getComputedStyle(canvas).color);
    canvas.style.color = "";
    return color;
  };
  const relook = (): void => {
    // Light text stands on a dark page.
    const card = colorOf("card") ?? (isDarkSurface(readColor(view.getComputedStyle(root.parentElement ?? root).color)) ? [25, 25, 28] : [255, 255, 255]);
    const isDark = isDarkColor(card);
    const home = homePaint(card, {
      floor: colorOf("floor") ?? (isDark ? [52, 52, 58] : [255, 255, 255]),
      walls: colorOf("walls") ?? (isDark ? [74, 74, 84] : [211, 211, 217]),
      furniture: colorOf("furniture") ?? (isDark ? [83, 83, 93] : [226, 226, 231]),
    });
    const colors = gardenPaint(isDark, { grass: colorOf("grass"), leaf: colorOf("leaf"), soil: colorOf("soil"), water: colorOf("water") });
    const accent = colorOf("accent") ?? (isDark ? [74, 151, 255] : [26, 123, 242]);
    const lost = colorOf("lost") ?? home.lost;
    const all = JSON.stringify([home, colors, accent, lost]);
    if (all === last) return;
    last = all;
    if (garden) garden.paint = colors;
    look = {
      isDark,
      home,
      garden: colors,
      accent,
      lost,
      one: 1,
      share: 0,
      scale: 1,
      width: 0,
      height: 0,
      at,
      onFloor(pen, paint, z = 0) {
        pen.save();
        const [a, b, c, d] = HOME_MAP_MATRIX;
        pen.transform(a * scale, b * scale, c * scale, d * scale, ...at(0, 0, z));
        paint();
        pen.restore();
      },
    };
  };

  /* The two pictures that stay */
  const kept = [page.createElement("canvas"), page.createElement("canvas")] as const;
  const pens = kept.map((picture) => picture.getContext("2d")!);
  let made = "";
  const size = (picture: HTMLCanvasElement, pen: CanvasRenderingContext2D, fine: number): void => {
    const [w, h] = [Math.round(width * fine), Math.round(height * fine)];
    if (picture.width !== w || picture.height !== h) [picture.width, picture.height] = [w, h];
    pen.setTransform(fine, 0, 0, fine, 0, 0);
    pen.clearRect(0, 0, width, height);
  };
  const keep = (fine: number): void => {
    const now = [width, height, fine, share.toFixed(4), last].join();
    if (now === made) return;
    made = now;
    const moment: HomeMoment = {
      width,
      height,
      top: 0,
      stand: 1,
      yaw: -18,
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
    };
    kept.forEach((picture, i) => size(picture, pens[i]!, fine));
    painter.ground(pens[0]!, moment, look!.home);
    painter.things(pens[1]!);
  };

  /* Parts that lie over the picture. At rest their own styles say where they are. */
  let isMoved = false;
  const place = (): void => {
    const isAway = camera.isMoving;
    if (!isAway && !isMoved) return;
    isMoved = isAway;
    for (const part of root.querySelectorAll<HTMLElement>("[data-home-map-part]")) {
      const id = part.dataset.homeMapPart;
      const room = plan.rooms.find((one) => one.id === id);
      const box = (room ?? plan.garden?.zones.find((one) => one.id === id))?.box;
      if (!box) continue;
      // The page put rooms where `home` shows them, zones where `garden` does.
      const end = room ? views.home : views.garden;
      const full = fit(end);
      const [x, y] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
      const [u, v] = lay(x - end.x, y - end.y);
      const [p, q] = at(x, y);
      part.style.translate = isAway ? `${p - width / 2 - u * full}px ${q - height / 2 - v * full}px` : "";
    }
  };

  startDrawing(canvas, {
    interval: 0,
    draw(delta) {
      if (!width || !height || !look) return false;
      const isBusy = options.step?.(delta) === true;
      aim();
      const fine = Math.min(2, view.devicePixelRatio || 1);
      keep(fine);
      size(canvas, context, fine);
      Object.assign(look, { one: 1 / scale, share, scale, width, height });
      const now = look;
      context.drawImage(kept[0], 0, 0, width, height);
      if (options.under) now.onFloor(context, () => options.under!(context, now));
      context.drawImage(kept[1], 0, 0, width, height);
      if (options.over) {
        const pen = topPen ?? context;
        if (topPen) size(top!, topPen, fine);
        pen.save();
        options.over(pen, now);
        pen.restore();
      }
      place();
      // From here on the canvas shows what the picture of the server showed.
      root.dataset.live ??= "";
      return isBusy || camera.isMoving;
    },
    resize(w, h) {
      width = w;
      height = h;
    },
    recheck: relook,
  });
  relook();

  const press = (event: MouseEvent): void => {
    if (!options.onPress || (event.target as Element).closest("button, a, input")) return;
    const box = canvas.getBoundingClientRect();
    // The page may be zoomed by a transform.
    const u = ((event.clientX - box.left) / box.width - 0.5) * (width / scale);
    const v = (((event.clientY - box.top) / box.height - 0.5) * (height / scale)) / FLAT;
    const id = homeMapPart(plan, goal, u * COS + v * SIN + middle[0], v * COS - u * SIN + middle[1]);
    if (id !== undefined) options.onPress(id, event);
  };
  root.addEventListener("click", press);

  return {
    wake,
    update() {
      const next = placeNow();
      if (next !== goal) {
        goal = next;
        camera.to(Number(next === "garden"), MOVE);
      }
      wake();
    },
    destroy() {
      root.removeEventListener("click", press);
      camera.stop();
      stopDrawing(canvas);
    },
  };
}
