import type { Copy, Shape } from "./measure.ts";
import type { Num, Track } from "./tracks.ts";

/** What an app can tell `attachScenes`, all of it optional. */
export interface ScenesOptions {
  /**
   * A finger pulled a part from one scene to another. The change goes on from there. Return `false` to refuse: it goes back.
   */
  onSceneChange?: (scene: string) => unknown;
  /** How far a pull is: `0` the scene in `from`, `1` the one in `to`. Also in `--scene-progress` on the part. Read once. */
  onProgress?: (progress: number, part: HTMLElement) => void;
  /** Keeps fingers from pulling any part. */
  isDisabled?: boolean;
  /** Leaves out the tick in the hand. */
  isSilent?: boolean;
  /** A change has ended: the scene is ordinary markup again. */
  onRest?: (scene: string) => void;
}

/** What an app can do with the scenes afterwards. */
export interface ScenesController {
  /** The scene that is shown, or on its way. */
  readonly scene: string;
  /** Whether a change is on its way right now. */
  readonly isMoving: boolean;
  /** Springs to the scene of this name. */
  go(scene: string): void;
  /** Hands over the first press of a page that was cold. */
  press(event: PointerEvent): void;
  /** Ends a pull as if the finger had never moved. */
  cancel(): void;
  /** Stops listening and leaves ordinary markup behind. */
  destroy(): void;
}

/** The two scenes a finger can pull a part between. */
export interface Pull {
  /** Name of the scene that counts as `0`. */
  from: string;
  /** Name of the scene that counts as `1`. */
  to: string;
}

/** A rounded box relative to the root, without any speed. */
export interface Rect {
  /** Left edge in pixels of the root. */
  x: number;
  /** Top edge in pixels of the root. */
  y: number;
  /** Width in pixels of the root. */
  w: number;
  /** Height in pixels of the root. */
  h: number;
  /** Radius of all four corners. */
  r: number;
}

/** A shadow that is on screen now, with how much of it shows. */
export interface SeenShadow {
  /** The scene this shadow belongs to. */
  shape: Shape;
  /** How visible it is and how fast that changes. */
  opacity: Num;
}

/** A part as it is at this moment, relative to the root. */
export interface SeenPart {
  /** Left edge and how fast it moves. */
  x: Num;
  /** Top edge and how fast it moves. */
  y: Num;
  /** Width and how fast it grows. */
  w: Num;
  /** Height and how fast it grows. */
  h: Num;
  /** Radius and how fast it grows. */
  r: Num;
  /** Background of the shape, also halfway between two. */
  color: string;
  /** What is in the shape, by name. */
  items: Seen;
  /** Scenes that still show something of themselves. */
  shapes: Shape[];
  /** Shadows that have not faded out yet. */
  shadows: SeenShadow[];
}

/** A shadow that fades in or out during a change. */
export interface MovingShadow {
  /** The scene this shadow belongs to. */
  shape: Shape;
  /** How it fades in or out. */
  opacity: Track;
}

/** A shape that is on its way to the next scene. */
export interface MovingPart {
  /** The element with `data-scene-part` on it. */
  part: HTMLElement;
  /** The point of the shape that is tracked, `0` start to `1` end, across and down. */
  anchor: [number, number];
  /** Way of the tracked point, across. */
  x: Track;
  /** Way of the tracked point, down. */
  y: Track;
  /** Size and radius of the shape on their way. */
  box: Box;
  /** Background it has now, and the one it gets. */
  color: [from: string, to: string];
  /** What travels inside of the shape. */
  items: Going[];
  /** Scenes that are drawn during the change, the last one stays. */
  shapes: Shape[];
  /** The scene it ends with. */
  target?: Shape;
  /** It comes out of another shape, or goes into one. */
  isSplit: boolean;
  /** Shadows that fade in or out on the way. */
  shadows: MovingShadow[];
  /** The element that is drawn as the shape, once it is staged. */
  group?: HTMLElement;
}

/** Width and height at this moment, with their speed. */
export interface SeenSize {
  /** Width and how fast it grows. */
  w: Num;
  /** Height and how fast it grows. */
  h: Num;
}

/** One of the copies an item shows at this moment. */
export interface SeenCopy {
  /** Which copy it is, as it was measured. */
  copy: Copy;
  /** How visible it is and how fast that changes. */
  opacity: Num;
  /** How far it has grown into place. */
  arrival: Num;
  /** Drawn size to laid out size. */
  ratio: Num;
}

/** An item as it is at this moment, relative to the box around it, with the speed it has. */
export interface SeenItem {
  /** Left edge and how fast it moves. */
  x: Num;
  /** Top edge and how fast it moves. */
  y: Num;
  /** Width and how fast it grows. */
  w: Num;
  /** Height and how fast it grows. */
  h: Num;
  /** Radius and how fast it grows. */
  r: Num;
  /** All copies that show, the leaving ones too. */
  copies: SeenCopy[];
  /** Whether its box changes shape right now instead of being scaled. */
  isStretched: boolean;
  /** What is inside of a stretched box. */
  children: Seen;
}

/** Everything that shows inside of one box, by name. */
export type Seen = Map<Copy["key"], SeenItem>;

/** A copy on its way in or out. */
export interface GoingCopy {
  /** Which copy it is, as it was measured. */
  copy: Copy;
  /** How it fades in or out. */
  opacity: Track;
  /** How it grows into place, or shrinks away. */
  arrival: Track;
  /** Its size compared to the main copy. */
  share: number;
}

/** An item on its way. */
export interface Going {
  /** Name it has in both scenes, or the element. */
  key: Copy["key"];
  /** The point that is tracked, `0` start to `1` end, across and down. */
  anchor: [number, number];
  /** The edge it rides with, `0` start to `1` end, across and down. */
  hang: [number, number];
  /** Way of the tracked point, across. */
  x: Track;
  /** Way of the tracked point, down. */
  y: Track;
  /** The copy that will stay, or the last one. Sizes are relative to it. */
  main: Copy;
  /** Size compared to the main copy, unless its box stretches. */
  scale?: Track;
  /** Width, height and radius of a box that stretches. */
  box?: Box;
  /** The copies that are drawn, the main one first. */
  copies: GoingCopy[];
  /** What travels inside of a stretched box. */
  children: Going[];
  /** Radius the main copy starts with, when scaling alone does not give it. */
  corner?: number;
}

/** Width, height and radius of a box on their way. */
export interface Box {
  /** How the width springs to its end. */
  w: Track;
  /** How the height springs to its end. */
  h: Track;
  /** How the radius springs to its end. */
  r: Track;
  /** Width the box ends with. */
  width: number;
  /** Height the box ends with. */
  height: number;
}
