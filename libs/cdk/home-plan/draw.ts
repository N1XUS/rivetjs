// Draws the home on a canvas, flat or standing up, from any side. There is no engine behind it: the home is seen from far away, so
// parallel lines stay parallel, the floor is one flat picture under a plain matrix, and everything that stands is a few four-sided
// shapes in the right order.
// - Lamps cast real light. Rays from the lamp to every end of a wall give the lit shape; many lamps side by side stand for one lamp with
//   a size, which makes soft edges. That picture is made once; afterwards only its strength and its color change.
// - How bright a wall or a piece of furniture is, is read once from the same picture.
import { clamp } from "../gestures/utils.ts";
import { colorAlong, mixRgb, type Rgb } from "../light-tone/tone.ts";
import { css, times, type Paint } from "./colors.ts";
import {
  homeBounds,
  homeView,
  isIn,
  isLevel,
  lampHeight,
  lampPoints,
  LIGHT_FALL,
  lightShape,
  middleOf,
  homeDevices,
  openPart,
  outsideOf,
  roomAt,
  roomOf,
  sunShape,
  WALL,
  type Box,
  type HomeDoor,
  type HomeFurniture,
  type HomeLamp,
  type HomePlanShape,
  type HomeRoom,
  type Line,
  type Point,
} from "./plan.ts";

/** One lamp at this moment. */
export interface LampLight {
  /** 0 to 1. */
  level: number;
  /** Three colors, or none: then it is the light color of the plan. */
  colors: readonly Rgb[] | undefined;
  /** Grows with every change of `colors`. */
  version: number;
  isAsked: boolean;
  isLost: boolean;
}

/** A blind or a door that was asked, or did not answer: it gets a dot for as long as that lasts. */
export interface DeviceMark {
  /** 0: no dot, 1: all of it. */
  share: number;
  isAsked: boolean;
  isLost: boolean;
}

/** Everything that moves. */
export interface HomeMoment {
  /** Size of the canvas in CSS pixels. */
  width: number;
  height: number;
  /** Pixels at the top that belong to something else. */
  top: number;
  /** 0: flat, 1: standing. May swing past both. */
  stand: number;
  /** Degrees. */
  yaw: number;
  /** How open a room is, by id: 1 fills the view, nothing open is the whole home. From one room to the next one falls while the other rises. */
  open: Readonly<Record<string, number>>;
  /** 0: closed, 1: open. By id. */
  doors: Readonly<Record<string, number>>;
  blinds: Readonly<Record<string, number>>;
  lamps: Readonly<Record<string, LampLight>>;
  marks: Readonly<Record<string, DeviceMark>>;
  /** How much sun comes through the windows. */
  daylight: number;
  /** Milliseconds, for what pulses. */
  time: number;
  /** A camera of your own instead of the one that fits home and rooms. */
  camera?: HomeCamera | undefined;
  /** Walls and furniture this much of their height, for a look over them. @default 1 */
  tallness?: number | undefined;
  /** How much of an addition is there, 0 to 1. @default 1 */
  addition?: number | undefined;
}

export interface HomeCamera {
  /** The point of the plan that is in the middle, and pixels per unit. */
  x: number;
  y: number;
  scale: number;
  /** Radians from straight above. */
  tilt: number;
}

/** What an addition draws with. Everything is in units of the plan. */
export interface HomeBrush {
  readonly pen: CanvasRenderingContext2D;
  /** Pixels per unit, and how much of a height is seen from this side. */
  readonly scale: number;
  readonly up: number;
  at(x: number, y: number, z?: number): [number, number];
  /** Until `restore` the pen draws on a floor, `z` above the ground. */
  layFlat(z?: number): void;
}

/** More than the home, drawn with it: a garden (`createGarden`). Its code comes only with whoever hands it over. */
export interface HomeAddition {
  /** Below and around the home, before anything of the home. */
  ground(brush: HomeBrush): void;
  /** What stands there. It is sorted together with walls and furniture. */
  readonly things: readonly { readonly ground: Box; draw(brush: HomeBrush): void }[];
}

const OUTER = 42;
const INNER = 29;
/** How much of the other rooms the card covers while one is open. */
const VEIL = 0.78;
/** A wall that would hide the room steps down to this. */
const LOW = 6;
const SILL = 11;
const DEEP = 6;
/** Pixels per unit in the pictures of light. */
const FINE = 2;
const LAMPS = 32;

const smooth = (x: number): number => {
  const v = clamp(x, 0, 1);
  return v * v * (3 - 2 * v);
};
const mix = (a: number, b: number, share: number): number => a + (b - a) * share;

/** What reaches one point: from every lamp how much, and from which part of its colors. */
interface Reach {
  readonly by: Float32Array;
  readonly along: Float32Array;
}

interface Light {
  readonly lamp: HomeLamp;
  readonly box: Box;
  readonly mask: HTMLCanvasElement;
  readonly tint: HTMLCanvasElement;
  /** What the tint was made of. */
  made: string;
}

interface Thing {
  /** Rooms it belongs to. */
  readonly rooms: readonly string[];
  /** The ground it stands on, to find out who hides whom. */
  readonly ground: Box;
  readonly draw: (thing: Thing) => void;
  readonly isWall?: boolean;
}

interface Piece extends Thing {
  readonly line: Line;
  readonly isFlat: boolean;
  readonly edge: -1 | 0 | 1;
  /** Blind in front of a window, `""` for a window without one. */
  readonly window: { readonly line: Line; readonly blind: string } | undefined;
  readonly low: readonly [Reach, Reach];
  readonly high: readonly [Reach, Reach];
  /** Added at both ends: walls meet in corners. */
  readonly ends: readonly [number, number];
}

export interface HomePainter {
  /** Where a point is on the canvas, as of the last `aim`. */
  at(x: number, y: number, z?: number): [number, number];
  /** Points the camera, without drawing. */
  aim(moment: HomeMoment): void;
  /** The whole picture: `ground`, then `things`. */
  draw(context: CanvasRenderingContext2D, moment: HomeMoment, paint: Paint): void;
  /** First half of the picture: aims, then slab, floors, light, sun. */
  ground(context: CanvasRenderingContext2D, moment: HomeMoment, paint: Paint): void;
  /** Between the halves: lets `paint` draw in floor units, `z` above the floor. */
  onFloor(paint: (context: CanvasRenderingContext2D) => void, z?: number): void;
  /** Second half, on what `ground` was given or on a picture of its own: all that stands, back to front, then the marks. */
  things(context?: CanvasRenderingContext2D): void;
}

export function createHomePainter(plan: HomePlanShape, page: Document, addition?: HomeAddition): HomePainter {
  const bounds = homeBounds(plan);
  const [middleX, middleY] = middleOf(bounds);
  const all = homeView(plan);
  const lamps = plan.lamps ?? [];
  const furniture = plan.furniture ?? [];
  const roomsNear = (x: number, y: number, slack: number): string[] => plan.rooms.filter((room) => isIn(room.box, x, y, slack)).map((room) => room.id);

  /* Light */
  const picture = (box: Box): HTMLCanvasElement => {
    const canvas = page.createElement("canvas");
    canvas.width = Math.max(1, (box[2] - box[0]) * FINE);
    canvas.height = Math.max(1, (box[3] - box[1]) * FINE);
    return canvas;
  };
  const pixels: { data: Uint8ClampedArray; width: number; height: number }[] = [];
  const lights = lamps.map((lamp): Light => {
    const [x, y] = lamp.at;
    const box: Box = [
      Math.floor(Math.max(bounds[0], x - lamp.reach - 6)),
      Math.floor(Math.max(bounds[1], y - lamp.reach - 6)),
      Math.ceil(Math.min(bounds[2], x + lamp.reach + 6)),
      Math.ceil(Math.min(bounds[3], y + lamp.reach + 6)),
    ];
    const mask = picture(box);
    const context = mask.getContext("2d", { willReadFrequently: true })!;
    context.setTransform(FINE, 0, 0, FINE, -box[0] * FINE, -box[1] * FINE);
    context.globalCompositeOperation = "lighter";
    for (const point of lampPoints(plan, lamp, LAMPS)) {
      const glow = context.createRadialGradient(...point, 0, ...point, lamp.reach);
      for (const [place, strength] of LIGHT_FALL) glow.addColorStop(place, `rgba(255,255,255,${strength / LAMPS})`);
      context.fillStyle = glow;
      trace(context, lightShape(plan.walls, ...point));
      context.fill();
    }
    pixels.push({ data: context.getImageData(0, 0, mask.width, mask.height).data, width: mask.width, height: mask.height });
    return { lamp, box, mask, tint: picture(box), made: "" };
  });
  const reach = (x: number, y: number): Reach => {
    const by = new Float32Array(lights.length);
    const along = new Float32Array(lights.length);
    lights.forEach(({ lamp, box }, n) => {
      const { data, width, height } = pixels[n]!;
      const px = Math.round((clamp(x, bounds[0], bounds[2]) - box[0]) * FINE);
      const py = Math.round((clamp(y, bounds[1], bounds[3]) - box[1]) * FINE);
      if (px >= 0 && py >= 0 && px < width && py < height) by[n] = data[(py * width + px) * 4 + 3]! / 255;
      along[n] = clamp(((x - lamp.at[0]) * 0.8 + (y - lamp.at[1]) * 0.4) / lamp.reach + 0.5, 0, 1);
    });
    return { by, along };
  };
  const tint = (light: Light, colors: readonly Rgb[] | undefined, version: number): void => {
    const made = colors ? `${version} ${paint.dark}` : paint.lamp.join();
    if (light.made === made) return;
    light.made = made;
    const { lamp, box, mask } = light;
    const context = light.tint.getContext("2d")!;
    context.globalCompositeOperation = "copy";
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = "source-in";
    if (colors) {
      const [x, y] = [(lamp.at[0] - box[0]) * FINE, (lamp.at[1] - box[1]) * FINE];
      const far = lamp.reach * FINE;
      const across = context.createLinearGradient(x - far * 0.5, y - far * 0.25, x + far * 0.5, y + far * 0.25);
      colors.forEach((color, i) => across.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, css(seen(color, 0.4))));
      context.fillStyle = across;
    } else context.fillStyle = css(paint.lamp);
    context.fillRect(0, 0, light.tint.width, light.tint.height);
  };
  /** A light color on a light plan is paler: the floor is bright already. */
  const seen = (color: Rgb, pale: number): Rgb => mixRgb(color, WHITE, pale * (1 - paint.dark));

  /* What stands: walls in short pieces, so that each has its own light on both sides and can be sorted from back to front. */
  const doors = plan.doors ?? [];
  const windows = [
    ...(plan.windows ?? []).map((line) => ({ line, blind: "" })),
    ...(plan.blinds ?? []).flatMap((blind) => blind.windows.map((line) => ({ line, blind: blind.id }))),
  ];
  const pieces: Piece[] = [];
  /** Long parts of the outer walls, for the edge of the floor. */
  const rims: { line: Line; isFlat: boolean; edge: number }[] = [];
  for (const wall of plan.walls) {
    const isFlat = isLevel(wall);
    const along = (line: Line): [number, number] =>
      isFlat ? [Math.min(line[0], line[2]), Math.max(line[0], line[2])] : [Math.min(line[1], line[3]), Math.max(line[1], line[3])];
    const across = isFlat ? wall[1] : wall[0];
    const [start, end] = along(wall);
    const isOn = (line: Line): boolean => isLevel(line) === isFlat && (isFlat ? line[1] : line[0]) === across && along(line)[0] < end && along(line)[1] > start;
    const holes = doors.filter((door) => isOn(door.line)).map((door) => along(door.line));
    const glazed = windows.filter((window) => isOn(window.line));
    const lineOf = (from: number, to: number): Line => (isFlat ? [from, across, to, across] : [across, from, across, to]);
    const cuts = [start, end, ...holes.flat(), ...glazed.flatMap((window) => along(window.line))]
      .filter((at) => at >= start && at <= end)
      .sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const [from, to] = [cuts[i - 1]!, cuts[i]!];
      const half = (from + to) / 2;
      if (to - from < 0.01) continue;
      const count = Math.max(1, Math.round((to - from) / 8));
      for (let n = 0; n < count; n++) {
        const [p, q] = [mix(from, to, n / count), mix(from, to, (n + 1) / count)];
        const line = lineOf(p, q);
        const [x, y] = middleOf(line);
        const edge = outsideOf(plan, x, y, isFlat);
        const rim = rims[rims.length - 1];
        if (
          edge &&
          rim &&
          rim.edge === edge &&
          rim.isFlat === isFlat &&
          (isFlat ? rim.line[2] === p && rim.line[1] === across : rim.line[3] === p && rim.line[0] === across)
        )
          rim.line = isFlat ? [rim.line[0], across, q, across] : [across, rim.line[1], across, q];
        else if (edge) rims.push({ line, isFlat, edge });
        if (holes.some(([a, b]) => half > a && half < b)) continue;
        const off = 4;
        const light = (side: number): readonly [Reach, Reach] => [
          reach(line[0] + (isFlat ? 0 : side), line[1] + (isFlat ? side : 0)),
          reach(line[2] + (isFlat ? 0 : side), line[3] + (isFlat ? side : 0)),
        ];
        pieces.push({
          line,
          isFlat,
          edge,
          window: glazed.find((window) => half > along(window.line)[0] && half < along(window.line)[1]),
          low: light(-off),
          high: light(off),
          ends: [p === start ? WALL : 0.5, q === end ? WALL : 0.5],
          rooms: roomsNear(x, y, 3),
          ground: isFlat ? [p, across - 1.9, q, across + 1.9] : [across - 1.9, p, across + 1.9, q],
          isWall: true,
          draw: drawWall as (thing: Thing) => void,
        });
      }
    }
  }
  interface Solid extends Thing {
    readonly piece: HomeFurniture;
    readonly light: Reach;
    /** Top of what it lies on. */
    readonly base: number;
  }
  const under = (x: number, y: number): number =>
    Math.max(0, ...furniture.filter((other) => !other.isOnTop && isIn(other.box, x, y)).map((other) => other.height));
  const solids = furniture.map((piece): Solid => {
    const [x, y] = middleOf(piece.box);
    return {
      piece,
      light: reach(x, y),
      base: piece.isOnTop ? under(x, y) : 0,
      rooms: roomsNear(x, y, 0),
      ground: piece.box,
      draw: drawSolid as (thing: Thing) => void,
    };
  });
  interface Leaf extends Thing {
    readonly door: HomeDoor;
    readonly isFlat: boolean;
    readonly edge: -1 | 0 | 1;
    /** Along the wall and into the room, one unit each. */
    readonly way: Point;
    readonly inward: Point;
    readonly long: number;
  }
  const leaves = doors.map((door): Leaf => {
    const [a, b, c, d] = door.line;
    const isFlat = isLevel(door.line);
    const long = Math.hypot(c - a, d - b);
    const [x, y] = middleOf(door.line);
    const home = roomOf(plan, door.line);
    const side = home && (isFlat ? middleOf(home.box)[1] < y : middleOf(home.box)[0] < x) ? -1 : 1;
    const inward: Point = isFlat ? [0, side] : [side, 0];
    const way: Point = [(c - a) / long, (d - b) / long];
    const tip: Point = [a + (way[0] + inward[0]) * long * 0.5, b + (way[1] + inward[1]) * long * 0.5];
    return {
      door,
      isFlat,
      edge: outsideOf(plan, x, y, isFlat),
      way,
      inward,
      long,
      rooms: home ? [home.id] : [],
      ground: [Math.min(a, c, tip[0]), Math.min(b, d, tip[1]), Math.max(a, c, tip[0]), Math.max(b, d, tip[1])],
      draw: drawLeaf as (thing: Thing) => void,
    };
  });
  interface Bulb extends Thing {
    readonly lamp: HomeLamp;
    readonly base: number;
  }
  /** What shows by its shape how it stands, and needs a dot only for the rest. */
  const quiet = homeDevices(plan).filter(({ kind }) => kind !== "lamp");
  const bulbs = lamps.map((lamp): Bulb => {
    const [x, y] = lamp.at;
    const room = roomAt(plan, x, y);
    return {
      lamp,
      base: lamp.kind === "ceiling" || !lamp.kind ? 0 : under(x, y),
      rooms: room ? [room.id] : [],
      ground: [x - 1, y - 1, x + 1, y + 1],
      draw: drawBulb as (thing: Thing) => void,
    };
  });
  const added = (addition?.things ?? []).map(({ ground, draw }): Thing => ({
    rooms: [],
    ground,
    draw() {
      const share = now.addition ?? 1;
      if (share <= 0.004) return;
      pen.globalAlpha *= share;
      draw(brush);
    },
  }));
  const things: readonly Thing[] = [...pieces, ...solids, ...leaves, ...bulbs, ...added];
  // The pictures were read for every wall and every piece; the numbers are not needed any more.
  pixels.length = 0;

  /** Who hides whom depends only on which way you look, not on the angle: each of the four ways is worked out once. */
  const orders: Partial<Record<number, readonly Thing[]>> = {};
  const order = (): readonly Thing[] => {
    const right = sin >= 0;
    const down = cos >= 0;
    return (orders[Number(right) + 2 * Number(down)] ??= (() => {
      const slack = 0.4;
      /** `a` is behind `b`. */
      const isBehind = ({ ground: a }: Thing, { ground: b }: Thing): boolean =>
        (right ? a[2] > b[0] + slack : a[0] < b[2] - slack) && (down ? a[3] > b[1] + slack : a[1] < b[3] - slack);
      const sorted: Thing[] = [];
      const done = new Set<number>();
      const put = (i: number): void => {
        if (done.has(i)) return;
        done.add(i);
        const thing = things[i]!;
        for (let n = 0; n < things.length; n++) {
          if (n === i || done.has(n)) continue;
          const other = things[n]!;
          if (isBehind(thing, other) && (!isBehind(other, thing) || (n < i && !thing.isWall))) put(n);
        }
        sorted.push(thing);
      };
      things.forEach((_, i) => put(i));
      return sorted;
    })());
  };

  /* Camera */
  let cos = 1;
  let sin = 0;
  /** Of the floor and of heights, seen from above at this angle. */
  let flat = 1;
  let up = 0;
  let scale = 1;
  let centerX = middleX;
  let centerY = middleY;
  let drop = 0;
  let halfX = 0;
  let halfY = 0;
  /** Rooms that are open or on the way, 0 to 1, and all of them together. */
  let opened: { room: HomeRoom; share: number }[] = [];
  let near = 0;
  const aim = (moment: HomeMoment): void => {
    const { width, height, stand, camera } = moment;
    const turn = (moment.yaw * stand * Math.PI) / 180;
    const tilt = camera ? Math.PI / 2 - camera.tilt : ((90 - 39 * stand) * Math.PI) / 180;
    cos = Math.cos(turn);
    sin = Math.sin(turn);
    flat = Math.sin(tilt);
    up = Math.cos(tilt);
    halfX = width / 2;
    if (camera) {
      halfY = height / 2;
      drop = near = 0;
      opened = [];
      ({ x: centerX, y: centerY, scale } = camera);
      return;
    }
    halfY = height / 2 + (moment.top / 2) * (1 - stand);
    const fit = (w: number, h: number, around: number, tall: number): number =>
      Math.max(
        0.01,
        Math.min(
          width / (w * Math.abs(cos) + h * Math.abs(sin) + around),
          (height - mix(moment.top, 44, stand)) / ((w * Math.abs(sin) + h * Math.abs(cos)) * flat + tall * up + around),
        ),
      );
    const [w, h] = [bounds[2] - bounds[0], bounds[3] - bounds[1]];
    const whole = fit(w, h, all.width - w, DEEP + 2);
    drop = 14 * up + (20 * stand) / whole;
    scale = whole;
    centerX = middleX;
    centerY = middleY;
    opened = [];
    near = 0;
    for (const room of plan.rooms) {
      const open = moment.open[room.id];
      if (!open) continue;
      const [a, b, c, d] = room.box;
      const close = homeView(plan, room.id);
      scale *= (fit(c - a, d - b, close.width - (c - a), OUTER - 4) / whole) ** open;
      centerX += (close.x - middleX) * open;
      centerY += (close.y - middleY) * open;
      // A spring may swing past both ends: the camera does, the light does not.
      const share = clamp(open, 0, 1);
      if (share) opened.push({ room, share });
      near += share;
    }
    near = Math.min(1, near);
  };
  const at = (x: number, y: number, z = 0): [number, number] => {
    const dx = x - centerX;
    const dy = y - centerY;
    return [(dx * cos - dy * sin) * scale + halfX, ((dx * sin + dy * cos) * flat - z * up + drop) * scale + halfY];
  };

  /* Drawing. These hold for one picture. */
  let pen!: CanvasRenderingContext2D;
  let paint!: Paint;
  let now!: HomeMoment;
  /** Strength of every lamp as it is drawn. */
  let power: number[] = [];
  let hasColors = false;
  let standing = 0;

  const layFlat = (z = 0): void => pen.transform(cos * scale, sin * flat * scale, -sin * scale, cos * flat * scale, ...at(0, 0, z));
  const brush: HomeBrush = {
    get pen() {
      return pen;
    },
    get scale() {
      return scale;
    },
    get up() {
      return up;
    },
    at,
    layFlat,
  };
  const block = ([a, b, c, d]: Box, corner: number): void => {
    pen.beginPath();
    pen.roundRect(a, b, c - a, d - b, corner);
    pen.fill();
  };
  const quad = (fill: string | CanvasGradient, a: Point, b: Point, c: Point, d: Point): void => {
    pen.fillStyle = fill;
    pen.beginPath();
    pen.moveTo(a[0], a[1]);
    pen.lineTo(b[0], b[1]);
    pen.lineTo(c[0], c[1]);
    pen.lineTo(d[0], d[1]);
    pen.fill();
  };
  /** How much of the view is given to other rooms than these. */
  const awayFrom = (isOwn: (id: string) => boolean): number => {
    let share = near;
    for (const one of opened) if (isOwn(one.room.id)) share -= one.share;
    return Math.max(0, share);
  };
  /** What is not in the open room steps back. */
  const fade = ({ rooms }: Pick<Thing, "rooms">): number => 1 - 0.86 * awayFrom((id) => rooms.includes(id));
  const glow = ({ by }: Reach): number => {
    let sum = 0;
    for (let n = 0; n < by.length; n++) sum += by[n]! * power[n]!;
    return Math.min(1, sum);
  };
  /** The color that light gives a wall or a piece of furniture: every lamp that reaches it, by its share. */
  const litBy = ({ by, along }: Reach, isWall: boolean): Rgb => {
    const base = isWall ? paint.lit : paint.warm;
    if (!hasColors) return base;
    let sum = 0;
    let [r, g, b] = [0, 0, 0];
    for (let n = 0; n < by.length; n++) {
      const share = by[n]! * power[n]!;
      if (!share) continue;
      const { colors } = now.lamps[lamps[n]!.id]!;
      let color = base;
      if (colors) {
        const light = colorAlong(colors, along[n]!);
        const pale = mixRgb(light, WHITE, 0.34);
        color = isWall
          ? mixRgb(paint.side, mixRgb(pale, times(light, 0.81), paint.dark), 0.74)
          : mixRgb(paint.body, mixRgb(pale, times(light, 0.74), paint.dark), 0.64);
      }
      r += color[0] * share;
      g += color[1] * share;
      b += color[2] * share;
      sum += share;
    }
    return sum ? [r / sum, g / sum, b / sum] : base;
  };

  /** A wall between you and the room steps down, so it never hides what is behind it. */
  const tall = (thing: Pick<Piece, "isFlat" | "edge" | "rooms">, x: number, y: number): number => {
    const way = thing.isFlat ? cos : sin;
    const high = mix(thing.edge ? OUTER : INNER, LOW, thing.edge ? smooth((thing.edge * way) / 0.45) : 0) * (now.tallness ?? 1);
    let top = high;
    for (const { room, share } of opened) {
      if (!thing.rooms.includes(room.id)) top -= high * share;
      else if (!thing.edge) {
        const [mx, my] = middleOf(room.box);
        const side = Math.sign(thing.isFlat ? y - my : x - mx);
        top -= (high - LOW) * smooth((side * way) / 0.45) * share;
      }
    }
    return Math.max(0, top);
  };

  function drawWall(piece: Piece): void {
    const away = 1 - fade(piece);
    const [x0, y0, x1, y1] = piece.line;
    const [mx, my] = middleOf(piece.line);
    const top = tall(piece, mx, my);
    const cap = css(away ? mixRgb(paint.cap, paint.card, away) : paint.cap);
    const [e0, e1] = piece.ends;
    const corners: readonly [Point, Point, Point, Point] = piece.isFlat
      ? [
          [x0 - e0, y0 - WALL],
          [x1 + e1, y0 - WALL],
          [x1 + e1, y0 + WALL],
          [x0 - e0, y0 + WALL],
        ]
      : [
          [x0 - WALL, y0 - e0],
          [x0 + WALL, y0 - e0],
          [x0 + WALL, y1 + e1],
          [x0 - WALL, y1 + e1],
        ];
    const hue = (share: number, by: number, light: Rgb): string => css(mixRgb(times(paint.side, by), times(light, by), share));
    const shine = (light: readonly [Reach, Reach], by: number, from: Point, to: Point): string | CanvasGradient => {
      const [a, b] = [glow(light[0]), glow(light[1])];
      const first = litBy(light[0], true);
      if (Math.abs(a - b) < 0.015) return hue((a + b) / 2, by, first);
      const across = pen.createLinearGradient(from[0], from[1], to[0], to[1]);
      across.addColorStop(0, hue(a, by, first));
      across.addColorStop(1, hue(b, by, litBy(light[1], true)));
      return across;
    };
    const face = (i: number, j: number, light: readonly [Reach, Reach] | false, by: number, high: number): void => {
      const [a, b] = [corners[i]!, corners[j]!];
      const [from, to] = [at(a[0], a[1]), at(b[0], b[1])];
      quad(light ? shine(light, by, from, to) : hue(0, by, paint.lit), from, to, at(b[0], b[1], high), at(a[0], a[1], high));
    };
    const sides = (high: number): void => {
      if (high <= 0 || up < 0.01) return;
      if (cos > 0) face(3, 2, piece.isFlat && piece.high, 0.95, high);
      else face(0, 1, piece.isFlat && piece.low, 0.95, high);
      if (sin > 0) face(1, 2, !piece.isFlat && piece.high, 1.03, high);
      else if (sin < 0) face(0, 3, !piece.isFlat && piece.low, 1.03, high);
    };
    const lid = (high: number, color: string): void => {
      const [a, b, c, d] = corners;
      quad(color, at(a[0], a[1], high), at(b[0], b[1], high), at(c[0], c[1], high), at(d[0], d[1], high));
    };
    const { window } = piece;
    if (!window) {
      sides(top);
      lid(top, cap);
      return;
    }
    const open = window.blind ? (now.blinds[window.blind] ?? 1) : 1;
    const sill = Math.min(top, SILL);
    sides(sill);
    lid(sill, cap);
    const strength = pen.globalAlpha;
    if (top - sill > 1 && up > 0.01) {
      pen.globalAlpha = strength * paint.glassShare;
      quad(css(paint.glass), at(x0, y0, sill), at(x1, y1, sill), at(x1, y1, top), at(x0, y0, top));
      pen.globalAlpha = strength;
      // The blind comes down from the top of the wall.
      const hem = mix(top, sill, 1 - open);
      if (top - hem > 0.4) {
        const light = piece.high[0];
        quad(css(mixRgb(times(paint.side, 1.12), litBy(light, true), glow(light) * 0.8)), at(x0, y0, hem), at(x1, y1, hem), at(x1, y1, top), at(x0, y0, top));
      }
      lid(top, cap);
    }
    if (now.stand < 0.99) {
      // From above: the open part of the window is glass.
      const [a, b, c, d] = openPart(window.line, open);
      const isOpen = piece.isFlat ? mx > Math.min(a, c) && mx < Math.max(a, c) : my > Math.min(b, d) && my < Math.max(b, d);
      if (isOpen) {
        pen.globalAlpha = strength * (1 - standing) * (1 - away);
        lid(top, css(paint.card));
        pen.strokeStyle = css(paint.glass);
        pen.lineWidth = 1.6 * scale;
        pen.beginPath();
        pen.moveTo(...at(x0, y0, top));
        pen.lineTo(...at(x1, y1, top));
        pen.stroke();
        pen.globalAlpha = strength;
      }
    }
  }

  function drawSolid({ piece, light, base }: Solid): void {
    if (standing <= 0.01) return;
    const lit = glow(light) * 0.9;
    const warm = litBy(light, false);
    const shade = piece.shade ?? 1;
    const corner = piece.corner ?? 4;
    const tallness = standing * (now.tallness ?? 1);
    const top = piece.height * tallness;
    const strength = pen.globalAlpha;
    pen.globalAlpha = strength * clamp(standing * 1.6, 0, 1);
    // Slices one above the other: rounded corners without any geometry of their own.
    pen.fillStyle = css(mixRgb(times(paint.body, 0.86 * shade), times(warm, 0.86), lit));
    const step = Math.max(0.8, 1 / (scale * up + 0.01));
    for (let z = base * tallness; z < top; z += step) {
      pen.save();
      layFlat(z);
      block(piece.box, corner);
      pen.restore();
    }
    pen.save();
    layFlat(top);
    pen.fillStyle = css(mixRgb(times(paint.body, shade), warm, lit));
    block(piece.box, corner);
    pen.restore();
    pen.globalAlpha = strength;
  }

  function drawLeaf(leaf: Leaf): void {
    const { door, way, inward, long } = leaf;
    const [x, y] = door.line;
    const [mx, my] = middleOf(door.line);
    const top = tall(leaf, mx, my);
    const angle = (now.doors[door.id] ?? 0) * 0.5;
    const [c, s] = [Math.cos(angle) * long, Math.sin(angle) * long];
    const end: Point = [x + way[0] * c + inward[0] * s, y + way[1] * c + inward[1] * s];
    if (up > 0.01) quad(css(mixRgb(paint.side, paint.cap, 0.55)), at(x, y), at(...end), at(...end, top), at(x, y, top));
    pen.strokeStyle = css(paint.cap);
    pen.lineWidth = 2.4 * scale;
    pen.beginPath();
    pen.moveTo(...at(x, y, top));
    pen.lineTo(...at(...end, top));
    pen.stroke();
  }

  function drawBulb({ lamp, base }: Bulb): void {
    const { level, colors, isAsked, isLost } = now.lamps[lamp.id]!;
    const strength = pen.globalAlpha;
    const isStanding = lamp.kind === "floor" || lamp.kind === "desk";
    const z = lampHeight(lamp) * standing;
    const [x, y] = at(...lamp.at, z);
    if (z > 1) {
      pen.strokeStyle = isStanding ? css(paint.cap) : css(paint.ink, paint.wireShare);
      pen.lineWidth = (lamp.kind === "floor" ? 1.4 : 0.8) * scale;
      pen.beginPath();
      pen.moveTo(...at(...lamp.at, base * standing));
      pen.lineTo(x, y);
      pen.stroke();
    }
    const own = colors && colorAlong(colors, 0.5);
    const dot = css(own ? mixRgb(times(own, 0.84), mixRgb(own, WHITE, 0.35), paint.dark) : paint.dot);
    const isOn = level > 0.01;
    pen.beginPath();
    pen.arc(x, y, 3.4 * scale, 0, 7);
    pen.fillStyle = css(paint.floor);
    pen.fill();
    if (isOn) {
      pen.globalAlpha = strength * (0.35 + 0.65 * level);
      pen.fillStyle = dot;
      pen.fill();
      pen.globalAlpha = strength;
    }
    pen.lineWidth = 1.3 * scale;
    pen.strokeStyle = isLost ? css(paint.lost) : isOn ? dot : css(paint.off);
    pen.stroke();
    if (isAsked) drawPulse(x, y, 1);
  }

  function drawPulse(x: number, y: number, share: number): void {
    const strength = pen.globalAlpha;
    pen.globalAlpha = strength * (0.5 + 0.5 * Math.sin(now.time / 90));
    pen.beginPath();
    pen.arc(x, y, 6.4 * scale * share, 0, 7);
    pen.stroke();
    pen.globalAlpha = strength;
  }

  /** Over everything else: a wall must not hide that something did not answer. */
  function drawMarks(): void {
    for (const { id, at: place, height, room } of quiet) {
      const { share, isAsked, isLost } = now.marks[id]!;
      if (share <= 0.01) continue;
      const [x, y] = at(...place, height * standing);
      pen.globalAlpha = Math.min(1, share * 2) * (1 - awayFrom((one) => one === room) * VEIL);
      pen.beginPath();
      pen.arc(x, y, 3.4 * scale * share, 0, 7);
      pen.fillStyle = css(isLost ? paint.lost : paint.floor);
      pen.fill();
      pen.lineWidth = 1.3 * scale;
      pen.strokeStyle = css(isLost ? paint.lost : paint.off);
      pen.stroke();
      if (isAsked) drawPulse(x, y, share);
    }
    pen.globalAlpha = 1;
  }

  const floors = (grow: number): void => {
    pen.beginPath();
    for (const { box } of plan.rooms) pen.rect(box[0] - grow, box[1] - grow, box[2] - box[0] + 2 * grow, box[3] - box[1] + 2 * grow);
    pen.fill();
  };

  const ground = (context: CanvasRenderingContext2D, moment: HomeMoment, look: Paint): void => {
    pen = context;
    paint = look;
    now = moment;
    aim(moment);
    standing = clamp(moment.stand, 0, 1);
    hasColors = false;
    power = lights.map((light) => {
      const { level, colors, version } = moment.lamps[light.lamp.id]!;
      if (level <= 0.004) return 0;
      if (colors) hasColors = true;
      tint(light, colors, version);
      return level ** 0.75;
    });
    pen.save();
    if (addition && (moment.addition ?? 1) > 0.004) {
      pen.save();
      pen.globalAlpha = moment.addition ?? 1;
      addition.ground(brush);
      pen.restore();
    }
    if (standing > 0.01) {
      // The edge of the floor.
      pen.fillStyle = css(paint.slab);
      pen.save();
      layFlat(-DEEP);
      floors(WALL);
      pen.restore();
      for (const { line, isFlat, edge } of rims) {
        if (edge * (isFlat ? cos : sin) <= 0) continue;
        const [a, b, c, d] = isFlat
          ? [line[0] - WALL, line[1] + WALL * edge, line[2] + WALL, line[3] + WALL * edge]
          : [line[0] + WALL * edge, line[1] - WALL, line[2] + WALL * edge, line[3] + WALL];
        quad(css(paint.slab), at(a, b), at(c, d), at(c, d, -DEEP), at(a, b, -DEEP));
      }
    }
    pen.save();
    layFlat();
    pen.fillStyle = css(paint.floor);
    floors(0);
    lights.forEach(({ box, tint: picture }, n) => {
      if (!power[n]) return;
      pen.globalAlpha = clamp(power[n]! * paint.lampShare, 0, 1);
      pen.drawImage(picture, box[0], box[1], box[2] - box[0], box[3] - box[1]);
    });
    pen.globalAlpha = 1;
    if (moment.daylight > 0) {
      for (const { line, blind } of windows) {
        const open = blind ? (moment.blinds[blind] ?? 1) : 1;
        const sun = sunShape(plan, line, open);
        if (!sun) continue;
        const [a, b, c, d] = sun.room.box;
        const share = paint.sunShare * moment.daylight;
        const fall = pen.createLinearGradient(...sun.from, ...sun.to);
        fall.addColorStop(0, css(paint.sun, share));
        fall.addColorStop(1, css(paint.sun, share * (1 - open * 0.75)));
        pen.save();
        pen.beginPath();
        pen.rect(a, b, c - a, d - b);
        pen.clip();
        pen.fillStyle = fall;
        trace(pen, sun.points);
        pen.fill();
        pen.restore();
      }
    }
    if (standing < 0.99) {
      pen.fillStyle = css(paint.ink, paint.inkShare * (1 - standing));
      for (const piece of furniture) if (!piece.isOnTop) block(piece.box, piece.corner ?? 4);
    }
    // Every open room lays its veil over all the others. Two on the way lie on each other and are thinner than one: the last pass
    // makes up for it, so a room that is no part of the change does not flicker.
    const veil = (strength: number, free: readonly HomeRoom[]): void => {
      if (strength < 0.001) return;
      pen.fillStyle = css(paint.card, strength);
      pen.beginPath();
      pen.rect(bounds[0], bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1]);
      for (const { box } of free) pen.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
      pen.fill("evenodd");
    };
    let clear = 1;
    for (const { room, share } of opened) {
      veil(share * VEIL, [room]);
      clear *= 1 - share * VEIL;
    }
    if (opened.length > 1) {
      veil(
        1 - (1 - near * VEIL) / clear,
        opened.map(({ room }) => room),
      );
    }
    pen.restore();
    pen.restore();
  };
  const onFloor = (paintIt: (context: CanvasRenderingContext2D) => void, z = 0): void => {
    pen.save();
    layFlat(z);
    paintIt(pen);
    pen.restore();
  };
  const drawThings = (context = pen): void => {
    pen = context;
    pen.save();
    for (const thing of order()) {
      // Walls and lamps find their own strength.
      pen.globalAlpha = thing.isWall ? 1 : fade(thing);
      thing.draw(thing);
    }
    drawMarks();
    pen.restore();
  };
  const draw = (context: CanvasRenderingContext2D, moment: HomeMoment, look: Paint): void => {
    ground(context, moment, look);
    drawThings();
  };
  return { at, aim, draw, ground, onFloor, things: (context) => drawThings(context) };
}

const WHITE: Rgb = [255, 255, 255];

function trace(context: CanvasRenderingContext2D, points: readonly Point[]): void {
  context.beginPath();
  points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
}
