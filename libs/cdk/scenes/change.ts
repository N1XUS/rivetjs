import { reducesMotion } from "../gestures/index.tsx";
import { fly } from "./flight.ts";
import type { Reading } from "./flight.ts";
import { isResized, placeOf } from "./measure.ts";
import type { Place, Shape } from "./measure.ts";
import { planPart } from "./part-plan.ts";
import type { SceneParts } from "./parts.ts";
import type { Progress } from "./progress.ts";
import { lookAtMoving, lookAtRest, seenShape } from "./seen-part.ts";
import type { SeenParts } from "./seen-part.ts";
import { stage } from "./stage.ts";
import type { Layer } from "./surface.ts";
import { held, plus } from "./tracks.ts";
import type { Num, Read, Track } from "./tracks.ts";
import type { MovingPart } from "./types.ts";
import { createWardrobe } from "./wardrobe.ts";

/** What else has to know about a change. */
interface ChangeOptions {
  /** Tells an app how far a pull is. */
  progress: Progress;
  /** The next scenes are laid out and measured. */
  onMeasure: (shapes: Shape[]) => void;
  /** The scene is ordinary markup again. */
  onRest: (scene: string) => void;
}

/** The way from what is on screen to a scene, see `createChange`. */
export type Change = ReturnType<typeof createChange>;

/** Where the root has moved with the new layout: a pill in the middle of the page got wider. */
function followRoot(before: SeenParts, from: Place, to: Place): void {
  const shift: Num = [(from.x - to.x) / to.scale, 0];
  const drop: Num = [(from.y - to.y) / to.scale, 0];
  for (const seen of before.values()) {
    seen.x = plus(seen.x, shift);
    seen.y = plus(seen.y, drop);
  }
}

/** Reads tracks where the finger holds them. `share` tells how much of the way it has made. */
const heldReading = (share: () => number): Reading => ({
  /** Value for this share of the way. */
  read: (track) => held(track, share()),
  /** Nothing moves by itself under a finger. */
  speed: () => 0,
});

/** Keeps the values and gives every track the speed of the finger, in ways per second. */
const thrownReading = (read: Read, velocity: number): Reading => ({
  read,
  /** The part of its own way it makes per second. */
  speed: (track) => (track.to - track.from) * velocity,
});

/** Springs the shapes from what is on screen to a scene. The next change takes over from there, with the speed they have. */
export function createChange(parts: SceneParts, { progress, onMeasure, onRest }: ChangeOptions) {
  const { root, shapesHost } = parts;
  const wardrobe = createWardrobe();
  let scene = root.dataset.scene ?? "";
  let moving: MovingPart[] = [];
  let layers: Layer[] = [];
  let animations: Animation[] = [];
  let reading: Reading = { read: (each) => each.to, speed: () => 0 };
  /** The last measured scene, to notice content that changed its size. */
  let rested: Shape[] = [];

  /** Leaves nothing of a change on the elements. */
  const undress = (): void => {
    progress.stop();
    for (const animation of animations) animation.cancel();
    animations = [];
    layers = [];
    wardrobe.undress();
    shapesHost?.replaceChildren();
    for (const surface of root.querySelectorAll("[data-scene-surface]")) surface.replaceChildren();
    delete root.dataset.moving;
  };

  /** Reads what is on screen now, with its speed. */
  const look = (): SeenParts => {
    if (!moving.length) return lookAtRest(parts.measure(), rested);
    return lookAtMoving(moving, (track: Track): Num => [reading.read(track), reading.speed(track)]);
  };

  /** Everything up to the first frame. `before` is on screen, `name` is where it goes. Tells whether there is anything to move. */
  const prepare = (before: SeenParts, name: string, from: Place): boolean => {
    undress();
    parts.show(name);
    const to = placeOf(root);
    const targets = new Map(parts.measure().map((shape) => [shape.part, shape]));
    rested = [...targets.values()];
    followRoot(before, from, to);
    moving = parts
      .parts()
      .filter((part) => before.has(part) || targets.has(part))
      .map((part) => planPart(part, before, targets));
    onMeasure(rested);
    if (!moving.length) return false;
    layers = stage(parts, moving, wardrobe.dress);
    return true;
  };

  /** Ends a change: the scene is ordinary markup. */
  const settle = (): void => {
    const last = rested;
    undress();
    parts.show(scene);
    moving = [];
    progress.clear();
    rested = parts.measure();
    progress.follow();
    onRest(scene);
    // What is in the scene changed while it moved.
    if (isResized(last, rested)) resize(last);
  };

  /** Plays the change from `before`. Tells whether there was anything to move. */
  const run = (before: SeenParts, name: string, from: Place): boolean => {
    if (!prepare(before, name, from)) return false;
    const flight = fly(moving, layers, wardrobe.dress);
    reading = flight.reading;
    animations = flight.animations;
    const own = animations;
    if (!flight.clock) settle();
    else
      flight.clock.onfinish = () => {
        if (animations === own) settle();
      };
    progress.follow();
    return true;
  };

  /** Tells whether springs may be used at all. */
  const canMove = (): boolean => !reducesMotion() && typeof root.animate === "function";

  /** Springs from the sizes in `last` to those the scene has now. */
  function resize(last: Shape[]): void {
    if (!canMove()) return;
    // A pill in the middle of the page has moved with its new size. Where it was is where the page puts it at the old size.
    for (const { part, w, h } of last) wardrobe.dress(part, { width: `${w}px`, height: `${h}px` });
    run(new Map(last.map((shape) => [shape.part, seenShape(shape)])), scene, placeOf(root));
  }

  return {
    resize,
    /** The scene that is shown, or on its way. */
    scene: (): string => scene,
    /** The shapes that are on their way, none at rest. */
    moving: (): MovingPart[] => moving,
    /** The scenes as they were measured last. */
    rested: (): Shape[] => rested,
    /** Value of a track at this moment. */
    read: (track: Track): number => reading.read(track),

    /** Measures the scene at rest again. Returns what was measured before. */
    measure(): Shape[] {
      const last = rested;
      rested = parts.measure();
      return last;
    },

    /** Springs to the scene of this name, or shows it at once. */
    to(name: string): void {
      scene = name;
      if (!canMove()) return settle();
      const from = placeOf(root);
      if (!run(look(), name, from)) settle();
    },

    /** Plans again from what is on screen: something in the scene got another size. */
    again: (): boolean => run(look(), scene, placeOf(root)),

    /** Lays out the way to a scene and waits for `followShare`. */
    hold(name: string): void {
      const from = placeOf(root);
      prepare(look(), name, from);
    },

    /** Draws the held change from now on where `share` says: how much of the way the finger has made. */
    followShare(share: () => number): void {
      reading = heldReading(share);
      for (const { element } of layers) wardrobe.dress(element, { "will-change": "transform" });
    },

    /** Lets the next change start with a speed: `velocity` in ways per second. */
    letGo(velocity: number): void {
      reading = thrownReading(reading.read, velocity);
    },

    /** Writes every element as the tracks say now. */
    draw(): void {
      for (const { element, pose } of layers) {
        const { transform, opacity } = pose(reading.read);
        wardrobe.dress(
          element,
          opacity === undefined ? { transform } : { transform, opacity: String(opacity) },
        );
      }
    },

    /** Leaves the scene as ordinary markup, without an end of the change. */
    destroy(): void {
      undress();
      parts.show(scene);
      moving = [];
    },
  };
}
