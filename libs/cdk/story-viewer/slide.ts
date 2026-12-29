import { clamp, directionOf, springValue } from "../gestures/index.tsx";
import type { DragEnd } from "../gestures/index.tsx";
import type { StoryParts } from "./parts.ts";

/** Share of the frame a person is dragged aside to go on, and the speed that is enough without it. */
const FAR_ENOUGH = 0.22;
const FLICK = 400;
const SPRING = { stiffness: 260, damping: 31 };
/** The one that gives way moves less than the one that comes, in percent. */
const LAG = 34;
/** Frames an app may take to draw the page of a neighbour. */
const LONGEST_WAIT = 10;

/** What the slide has to know about the viewer, and what it reports. */
interface SlideOptions {
  /** How many people have a story, read when it is needed. */
  storyCount(): number;
  /** The person whose turn it is, by index. */
  current(): number;
  /** Tells whether the viewer is open and not closing. */
  isOpen(): boolean;
  /** Width of the frame at rest, in pixels. */
  width(): number;
  /** Asks the app for the page of a second person, or for none. */
  onNeighbour(story: number | undefined): void;
  /** Called when two people are in sight, and when one is alone again. */
  onMoving(isMoving: boolean): void;
  /** Called when the neighbour has come: it is the current one from now on. */
  onArrive(story: number): void;
}

/** Changes the person in sight, see `createSlide`. */
export type Slide = ReturnType<typeof createSlide>;

/** The way from one person to the next, by itself or under a finger. The page of the neighbour exists only during it. */
export function createSlide({ frame, pageOf }: StoryParts, options: SlideOptions) {
  let neighbour: number | undefined;
  /** Whether the neighbour comes by itself; nobody holds it. */
  let isGoing = false;
  /** Reading direction of the frame, read once per slide and not with every value. */
  let direction: 1 | -1 = 1;
  /** Where the slide stood when a finger took it. */
  let grabbedAt = 0;

  /** 0: the current person is in place. 1: the next one is. -1: the one before is. */
  const share = springValue(0, {
    precision: 0.005,
    pose(now) {
      const side = Math.sign((neighbour ?? options.current()) - options.current()) * direction;
      const way = Math.abs(now);
      const leaving = {
        transform: way ? `translateX(${-side * LAG * way}%)` : "",
        opacity: String(1 - 0.6 * way),
        zIndex: "0",
      };
      const coming = { transform: `translateX(${side * 100 * (1 - way)}%)`, opacity: "1", zIndex: "1" };
      const current = [pageOf(options.current())!, leaving] as const;
      const next = pageOf(neighbour);
      return next ? [current, [next, coming] as const] : [current];
    },
  });

  /** Asks the app for another neighbour, unless it is there already. */
  const need = (story: number | undefined): void => {
    if (neighbour === story) return;
    neighbour = story;
    options.onNeighbour(story);
  };

  /** Runs once the app has drawn the neighbour, or when it takes too long. */
  const whenDrawn = (run: () => void, framesLeft = LONGEST_WAIT): void => {
    const wanted = neighbour;
    queueMicrotask(() => {
      if (neighbour !== wanted || !options.isOpen()) return;
      if (pageOf(wanted) || framesLeft === 0) return run();
      requestAnimationFrame(() => {
        if (neighbour === wanted) whenDrawn(run, framesLeft - 1);
      });
    });
  };

  /** Makes the neighbour the current person, at once. */
  const arrive = (): void => {
    if (neighbour === undefined) return;
    isGoing = false;
    share.stop();
    const story = neighbour;
    neighbour = undefined;
    pageOf(story)?.style.removeProperty("transform");
    options.onArrive(story);
    share.set(0);
  };

  /** Lets another person come, near or far, in one slide. */
  const goTo = (story: number, velocity = 0): void => {
    isGoing = true;
    direction = directionOf(frame);
    options.onMoving(true);
    need(story);
    const target = Math.sign(story - options.current());
    whenDrawn(() => share.to(target, { ...SPRING, velocity, onRest: arrive }));
  };

  /** Brings the current person back into place and drops the neighbour. */
  const goBack = (velocity: number): void => {
    isGoing = false;
    share.to(0, {
      ...SPRING,
      velocity,
      onRest() {
        need(undefined);
        options.onMoving(false);
      },
    });
  };

  return {
    goTo,

    /** Ends a slide that goes by itself: the one who comes is there. */
    finish(): void {
      if (isGoing) arrive();
    },

    /** Puts the current person in place, for a viewer that opens. */
    reset(): void {
      share.set(0);
    },

    /** Drops a neighbour that is only half in sight, for a viewer that closes. */
    dropNeighbour(): void {
      if (neighbour === undefined) return;
      share.stop();
      share.set(0);
      need(undefined);
    },

    /** Hands the slide to a finger, wherever it is. */
    grab(): void {
      grabbedAt = share.get();
      direction = directionOf(frame);
      isGoing = false;
      share.stop();
    },

    /** Moves both people with the finger, `x` pixels from where it took them. */
    drag(x: number): void {
      const now = grabbedAt - (x * direction) / Math.max(1, options.width());
      const next = options.current() + (now > 0 ? 1 : -1);
      const hasNext = now !== 0 && next >= 0 && next < options.storyCount();
      if (!hasNext) return share.set(0);
      options.onMoving(true);
      need(next);
      // The page may not be drawn yet: the next move finds it.
      share.set(clamp(now, -1, 1));
    },

    /** Decides who stays when the finger lifts: the way counts, a quick finger more. */
    release({ vx, isCancelled }: DragEnd): void {
      if (neighbour === undefined) return;
      const side = neighbour > options.current() ? 1 : -1;
      const velocity = (-vx * direction) / Math.max(1, options.width());
      const isFlick = Math.abs(vx) > FLICK;
      const goesOn = isFlick ? velocity * side > 0 : Math.abs(share.get()) > FAR_ENOUGH;
      if (goesOn && !isCancelled) goTo(neighbour, velocity);
      else goBack(velocity);
    },

    /** Stays where it is and calls nobody. */
    destroy: (): void => share.stop(),
  };
}
