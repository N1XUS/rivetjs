import { attachDrag, clamp, resist, tick } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import type { Change } from "./change.ts";
import { isNamed, pullOf } from "./parts.ts";
import type { SceneParts } from "./parts.ts";
import type { Progress } from "./progress.ts";
import type { MovingPart, Pull, ScenesOptions } from "./types.ts";

/** A pull of this much never closes or opens anything by itself. */
const SHORTEST_PULL = 60;

/** What a pull needs besides the parts. */
interface PullOptions {
  /** Lays out, holds and draws the change. */
  change: Change;
  /** Tells an app how far a pull is. */
  progress: Progress;
  /** Goes to a scene, also when it is the one on show. */
  go: (scene: string) => void;
  /** What the app wants to know and allows. */
  options: ScenesOptions;
}

/** Fingers between two scenes, see `createPulls`. */
export type Pulls = ReturnType<typeof createPulls>;

/** The scene at the other end of a pull. */
const otherEnd = (pull: Pull, scene: string): string => (scene === pull.from ? pull.to : pull.from);

/** The finger may go a little further than either end, with resistance. */
function soften(share: number): number {
  if (share > 1) return 1 + resist(share - 1, 0.12);
  return share < 0 ? resist(share, 0.08) : share;
}

/** How far a finger has to go, in pixels, with the sign of the edge that moves: a shape grows down or up. */
function wayOf({ box, y, anchor }: MovingPart): number {
  const grown = box.h.to - box.h.from;
  const top = y.to - anchor[1] * box.h.to - (y.from - anchor[1] * box.h.from);
  const bottom = top + grown;
  return Math.sign(top + bottom || 1) * Math.max(SHORTEST_PULL, Math.abs(grown));
}

/** Mixes the color of every shape for this share of the way. */
function mixColors(moving: MovingPart[], share: number): void {
  for (const { group, color } of moving)
    if (group && color[0] !== color[1])
      group.style.backgroundColor = `color-mix(in srgb, ${color[1]} ${clamp(share, 0, 1) * 100}%, ${color[0]})`;
}

/** Lets fingers pull parts between two scenes. Parts may come and go, so `find` looks again. */
export function createPulls(parts: SceneParts, { change, progress, go, options }: PullOptions) {
  const drags = new Map<HTMLElement, Gesture>();
  let isHeld = false;

  /** Follows a finger on this part and decides where it goes when it is let go. */
  const attachPull = (part: HTMLElement): Gesture => {
    let pull: Pull | undefined;
    let start = "";
    let share = 0;
    let way = 0;
    return attachDrag(part, {
      axis: "y",
      canStart: () => {
        pull = pullOf(part);
        const scene = change.scene();
        return !options.isDisabled && pull !== undefined && (scene === pull.from || scene === pull.to);
      },
      onStart() {
        start = change.scene();
        share = 0;
        isHeld = true;
        change.hold(otherEnd(pull!, start));
        // Until the finger decides, the scene it started from keeps the focus.
        for (const scene of parts.scenes()) scene.inert = !scene.hidden && !isNamed(scene, start);
        const each = change.moving().find((item) => item.part === part);
        if (!each) return;
        way = wayOf(each);
        const { from, to } = each.box.h;
        if (start === pull!.from) progress.begin(part, from, to);
        else progress.begin(part, to, from);
        change.followShare(() => share);
        change.draw();
      },
      onMove(delta) {
        share = soften(delta.y / way);
        change.draw();
        mixColors(change.moving(), share);
        progress.pulled(part, start === pull!.from ? share : 1 - share);
      },
      onEnd({ vy, isCancelled }) {
        isHeld = false;
        const velocity = vy / way;
        // Opening and closing both need a little less than half of the way.
        const isOver = !isCancelled && share + velocity * 0.12 > 0.45;
        const isBetween = share > 0 && share < 1;
        change.letGo(isBetween ? clamp(velocity, -12, 12) : 0);
        const next = isOver ? otherEnd(pull!, start) : start;
        const isTaken = isOver && options.onSceneChange?.(next) !== false;
        if (isOver && !options.isSilent) tick();
        // The app may have gone somewhere else already.
        if (change.scene() === start) go(isTaken ? next : start);
      },
    });
  };

  return {
    /** Tells whether a finger decides where it goes. */
    isHeld: (): boolean => isHeld,
    /** Drops parts that left, and listens to the ones that came. */
    find(): void {
      for (const [part, drag] of drags) {
        if (part.isConnected) continue;
        drag.destroy();
        drags.delete(part);
      }
      for (const part of parts.parts())
        if (pullOf(part) && !drags.has(part)) drags.set(part, attachPull(part));
    },
    /** Hands a press that began before to the part under it. */
    press(event: PointerEvent): void {
      const part = (event.target as Element).closest?.<HTMLElement>("[data-scene-part]");
      if (part) drags.get(part)?.press(event);
    },
    /** Takes the finger off all parts. */
    cancel: (): void => drags.forEach((drag) => drag.cancel()),
    /** Stops listening to all fingers. */
    destroy: (): void => drags.forEach((drag) => drag.destroy()),
  };
}
