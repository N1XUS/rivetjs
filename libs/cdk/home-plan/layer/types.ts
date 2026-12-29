import type { Box, HomeFloor, HomePlanShape } from "../plan.ts";

/** A place in the plan: along, across, and how high. */
export type HomePoint = readonly [x: number, y: number, z?: number];

/** How a line of a layer looks. */
export interface LineLook {
  /** The color of the line, in any form CSS knows. */
  color: string;
  /** How thick the line is, in units of the plan. @default 2 */
  width?: number;
  /** Lengths of dashes and gaps in turn, in units of the plan. */
  dash?: readonly number[];
  /** Moves the dashes along the line, in units. */
  shift?: number;
  /** How strong the line is, 0 to 1. @default 1 */
  opacity?: number;
}

/** How a box of a layer looks. */
export interface BoxLook {
  /** Any color CSS knows. The sides are shaded by themselves. */
  color: string;
  /** How high its top is, in units. */
  height: number;
  /** How high its bottom is, in units. @default 0 */
  from?: number;
}

/** Which sides of a box are seen, to draw something on them. */
export interface SeenSides {
  /** The `y` of the front. */
  y: number;
  /** The `x` of the side. */
  x: number;
  /** Whether the side is seen at all. */
  hasX: boolean;
}

/** What a layer draws with. It takes places in units of the plan and any color CSS knows. */
export interface HomeLayerBrush {
  /** An ordinary 2D context. In `floor` its units are the units of the plan, elsewhere pixels. */
  readonly pen: CanvasRenderingContext2D;
  /** Pixels for one unit of the plan. */
  readonly scale: number;
  /** How much of a height is seen: 0 from straight above. */
  readonly up: number;
  /** Whether the floor of the plan is a dark one. */
  readonly isDark: boolean;
  /** How high the next floor lies: more in the whole house, where they are apart. */
  readonly storey: number;
  /** How much of the layer is there, 0 to 1. It fades by itself; this is for more than that, like growing. */
  readonly share: number;
  /** Whether the pointer or the focus is on this thing. `box` gets lighter by itself. */
  readonly isActive: boolean;
  /** Where a point of the plan is on the canvas, in pixels. */
  at(x: number, y: number, z?: number): [number, number];
  /** Turns any color of CSS, `var(--accent)` too, into one a canvas understands. */
  color(css: string): string;
  /** Draws a line through some points, with round corners and ends. */
  line(points: readonly HomePoint[], look: LineLook): void;
  /** Fills the shape between some points. */
  face(points: readonly HomePoint[], color: string): void;
  /** Draws a box that stands, with its shaded sides. Tells which sides are seen. */
  box(box: Box, look: BoxLook): SeenSides;
}

/** The floor that is drawn. A plan without floors has neither id nor name. */
export type HomeLevel = HomePlanShape & Partial<Pick<HomeFloor, "id" | "name">>;

/** What a press on a thing tells and lets the app do. */
interface ThingPress {
  /** Id of the room that is open now. */
  readonly room: string | null;
  /** Opens a room, or leaves the open one. */
  openRoom(id: string | null): void;
}

/** Something of the app that stands in the house. */
export interface HomeThing {
  /** The ground it stands on. */
  readonly box: Box;
  /** How high its shape for the finger is. @default 0 */
  readonly height?: number;
  /** The room it belongs to: it goes with that room when another one is opened. */
  readonly room?: string;
  /** Its floor, for something that belongs to no room. @default the floor of `room`, else the lowest one */
  readonly floor?: string;
  /** Draws the thing as it is seen now. */
  draw(brush: HomeLayerBrush): void;
  /** Its name for a screen reader. */
  readonly label?: string | (() => string);
  /** Makes it a button: mouse, finger, keyboard, screen reader. At least 44 × 44 px of it can be hit. */
  onPress?(press: ThingPress): void;
}

/** A drawing of the app in the house: on the floor, or standing between walls and furniture. */
export interface HomeLayer {
  /** Draws on the floor, cut to the rooms, below walls and furniture. */
  floor?(brush: HomeLayerBrush, floor: HomeLevel): void;
  /** What stands in the house. Walls and furniture hide it as they should. */
  readonly things?: readonly HomeThing[];
  /**
   * Runs before a picture, with the time since the last one. `true`: there is more to come, so draw again. With reduced motion it gets
   * one long step and is not asked again until something changes.
   */
  frame?(seconds: number): boolean;
  /** Whether it is there. It comes and goes by itself; `brush.share` says how far. @default true */
  isShown?(): boolean;
  /** Whether furniture sinks and the lamps go down while it is shown. */
  readonly isAlone?: boolean;
}
