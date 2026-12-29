import type { Rgb } from "../../light-tone/tone.ts";
import type { Paint } from "../colors.ts";
import type { Box } from "../plan.ts";

/** The light of one lamp at one moment. */
export interface LampLight {
  /** How bright the lamp is, 0 to 1. */
  level: number;
  /** Three colors along the light, or none: then it is the light color of the plan. */
  colors: readonly Rgb[] | undefined;
  /** Grows with every change of `colors`, so that nobody has to compare them. */
  version: number;
  /** Whether the lamp was asked for something and has not answered yet. */
  isAsked: boolean;
  /** Whether the lamp did not answer the last change. */
  isLost: boolean;
}

/** The dot on a blind or a door that was asked, or did not answer. It is there for as long as that lasts. */
export interface DeviceMark {
  /** How much of the dot is there: 0 is no dot, 1 all of it. */
  share: number;
  /** Whether the device was asked for something and has not answered yet. */
  isAsked: boolean;
  /** Whether the device did not answer the last change. */
  isLost: boolean;
}

/** Everything that moves in a home, as it is at one moment. The painter draws nothing else than this. */
export interface HomeMoment {
  /** Width of the canvas in CSS pixels. */
  width: number;
  /** Height of the canvas in CSS pixels. */
  height: number;
  /** Pixels at the top that belong to something else. */
  top: number;
  /** How far the home stands up: 0 is flat, 1 stands. May swing past both. */
  stand: number;
  /** How far the home is turned, in degrees. */
  yaw: number;
  /**
   * How open a room is, by id: 1 fills the view, nothing open is the whole home. From one room to the next one falls while the other
   * rises.
   */
  open: Readonly<Record<string, number>>;
  /** How far each door is open by id, 0 to 1. */
  doors: Readonly<Record<string, number>>;
  /** How far each blind is open by id, 0 to 1. */
  blinds: Readonly<Record<string, number>>;
  /** The light of every lamp by id. */
  lamps: Readonly<Record<string, LampLight>>;
  /** The dots of blinds and doors by id. */
  marks: Readonly<Record<string, DeviceMark>>;
  /** How much sun comes through the windows, 0 to 1. */
  daylight: number;
  /** The time in milliseconds, for what pulses. */
  time: number;
  /** A camera of your own instead of the one that fits home and rooms. */
  camera?: HomeCamera | undefined;
  /** Draws walls and furniture at this share of their height, for a look over them. @default 1 */
  tallness?: number | undefined;
  /** How much of an addition such as the garden is there, 0 to 1. @default 1 */
  addition?: number | undefined;
  /** Where the floor of a house is seen, instead of the camera that fits this plan alone. Rooms open as they do without it. */
  view?: HomeSight | undefined;
  /** Closer on top of any camera: a point of the picture is at `scale` times itself plus `x` and `y`. */
  zoom?: HomeCloser | undefined;
  /** 1: another floor lies on top, so the outer walls stand on all sides and windows show the light behind them. @default 0 */
  closed?: number | undefined;
  /** How far furniture and lamps have made room for a drawing of the app. @default 0 */
  aside?: number | undefined;
}

/** How a picture is zoomed: a point of it is at `scale` times itself plus `x` and `y`. */
export interface HomeCloser {
  /** How many times larger than the whole picture. */
  readonly scale: number;
  /** Pixels that the enlarged picture is moved to the right. */
  readonly x: number;
  /** Pixels that the enlarged picture is moved down. */
  readonly y: number;
}

/** Where a floor of a house is seen. All floors share it but for `rise`. */
export interface HomeSight {
  /** The point of the plan in the middle, from left to right. */
  x: number;
  /** The point of the plan in the middle, from back to front. */
  y: number;
  /** Pixels for one unit of the plan. */
  scale: number;
  /** How far the picture is moved down, in units. */
  drop: number;
  /** How high the floor lies above the ground, in units. */
  rise: number;
  /** The middle of the picture in pixels from the left. */
  halfX: number;
  /** The middle of the picture in pixels from the top. */
  halfY: number;
}

/** A camera that an app or a map sets by itself. */
export interface HomeCamera {
  /** The point of the plan in the middle, from left to right. */
  x: number;
  /** The point of the plan in the middle, from back to front. */
  y: number;
  /** Pixels for one unit of the plan. */
  scale: number;
  /** How far it leans from straight above, in radians. */
  tilt: number;
}

/** What an addition draws with. Everything is in units of the plan. */
export interface HomeBrush {
  /** The 2D context of the picture that is drawn now. */
  readonly pen: CanvasRenderingContext2D;
  /** Pixels for one unit of the plan. */
  readonly scale: number;
  /** How much of a height is seen from this side, 0 from straight above. */
  readonly up: number;
  /** Finds the pixel of a point of the plan, `z` above the floor. */
  at(x: number, y: number, z?: number): [number, number];
  /** Lets the pen draw on a floor, `z` above the ground, until `restore`. */
  layFlat(z?: number): void;
}

/** More than the home, drawn with it: a garden (`createGarden`). Its code comes only with whoever hands it over. */
export interface HomeAddition {
  /** Draws below and around the home, before anything of the home. */
  ground(brush: HomeBrush): void;
  /** What stands there. It is sorted together with walls and furniture. */
  readonly things: readonly HomeAdded[];
}

/** One thing that stands in or around the home and is drawn by somebody else. */
export interface HomeAdded {
  /** The ground it stands on, to find out who hides whom. */
  readonly ground: Box;
  /** Rooms it belongs to: it goes with them when another one is opened. By default it always stays. */
  readonly rooms?: readonly string[] | undefined;
  /** Draws the thing as it is seen now. */
  draw(brush: HomeBrush): void;
}

/** Draws one plan. The first half of a picture is `ground`, the second is `things`, so that something may be drawn in between. */
export interface HomePainter {
  /** Finds the pixel of a point of the plan, as of the last `aim`. */
  at(x: number, y: number, z?: number): [number, number];
  /** Points the camera, without drawing anything. */
  aim(moment: HomeMoment): void;
  /** Draws the whole picture: `ground`, then `things`. */
  draw(context: CanvasRenderingContext2D, moment: HomeMoment, paint: Paint): void;
  /** Draws the first half of the picture: aims, then slab, floors, light and sun. */
  ground(context: CanvasRenderingContext2D, moment: HomeMoment, paint: Paint): void;
  /** Lets `paint` draw in floor units, `z` above the floor. For use after `ground` or `things`. */
  onFloor(paint: (context: CanvasRenderingContext2D, brush: HomeBrush) => void, z?: number): void;
  /** Draws the second half, on what `ground` was given or on a picture of its own: all that stands, back to front, then the marks. */
  things(context?: CanvasRenderingContext2D): void;
  /** Takes other things in place of the added ones. Light and walls stay as they are. */
  add(things: readonly HomeAdded[]): void;
}
