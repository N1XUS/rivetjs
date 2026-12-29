import type { Film, Put } from "./film.ts";
import { layoutIn } from "./places.ts";
import { isStaying } from "./parts.ts";
import { laidWidthOf } from "./resized.ts";
import type { FilmValue, FilmValueOptions } from "./track.ts";

/**
 * What of an element may change: the edge where its text starts, its top, a size that is drawn by scaling from that edge, or its real
 * width (`size`), for which it is laid out anew in every picture.
 */
export type Side = "x" | "y" | "width" | "height" | "size";

/** How an element follows its place in the layout. */
export interface FollowOptions {
  /** What of it is followed; sizes only for flat shapes, because text would be squeezed. @default ["x"] */
  sides?: readonly Side[];
  /** Pixels that its stylesheet clips away at either end; they stay as wide while the rest is scaled. @default 0 */
  cut?: number;
  /** A followed element around this one, whose way must not be counted twice. */
  inside?: HTMLElement | null;
}

/** One element that is followed, with a value for each of its sides. */
interface Follower {
  /** Pixels clipped away at either end, which the scale must not count. */
  cut: number;
  /** The followed element around it, if there is one. */
  inside?: HTMLElement | null;
  /** One moving value for each followed side. */
  values: Partial<Record<Side, FilmValue>>;
  /** Names of these values in the film, to take them out again. */
  names: string[];
  /** Whether it had a place in the layout when it was last read. */
  isLaidOut: boolean;
}

/**
 * What an element makes of a layout that is there only during the way: `rest` goes on to where it stands afterwards, `here` goes to its place
 * in this layout, `still` is there at once.
 */
export type Aim = "rest" | "here" | "still";

/** Elements that travel from their old place in the layout to the new one. */
export interface Followers {
  /** Begins to follow an element; its present place is where it starts. */
  add(element: HTMLElement | null | undefined, options?: FollowOptions): void;
  /** Stops following an element that left the page. */
  remove(element: HTMLElement): void;
  /** Reads the layout: what it finds is where everything goes next, all that moves with the same spring. */
  read(spring?: FilmValueOptions): void;
  /** Takes the present place of some elements as if they had always been there. */
  arrive(elements: Iterable<Element>): void;
  /** Reads heights once more, in a layout that stays only until the way is over. `aimOf` tells what each element makes of it. */
  readAgain(aimOf: (element: HTMLElement) => Aim): void;
  /** Picks the elements that are on their way; call it when places and goals are set, before the film draws. */
  pick(): void;
  /** Tells the film where every picked element stands. */
  draw(put: Put): void;
  /** Gives the moving value of one side, for a finger that holds it. */
  valueOf(element: HTMLElement, side: Side): FilmValue | undefined;
}

/** Differences of place below this many pixels are not seen. */
const PRECISION = 0.05;
/** The sides that tell a place, not a size. */
const AXES = ["x", "y"] as const;

/**
 * Follows elements through changes of the layout. Springs with the same numbers move in step, so an edge, the page beside it and the line
 * between them stay together without knowing of each other, in every direction of text and on both sides.
 */
export function createFollowers(root: HTMLElement, film: Film): Followers {
  const followers = new Map<HTMLElement, Follower>();
  /** Only these are drawn: a long menu has hundreds of rows that stay where they are. */
  const moving = new Set<HTMLElement>();
  let count = 0;
  let isRtl = false;

  /** Begins to follow an element from its present place. */
  function add(
    element: HTMLElement | null | undefined,
    { sides = ["x"], cut = 0, inside }: FollowOptions = {},
  ): void {
    if (!element || followers.has(element)) return;
    const id = ++count;
    const follower: Follower = { cut, inside, values: {}, names: [], isLaidOut: false };
    for (const side of sides) {
      const name = `follow-${id}-${side}`;
      follower.names.push(name);
      follower.values[side] = film.value(name, 0, { precision: PRECISION });
    }
    followers.set(element, follower);
    isRtl = getComputedStyle(root).direction === "rtl";
    readOne(element, follower);
  }

  /** Forgets an element and its values. */
  function remove(element: HTMLElement): void {
    followers.get(element)?.names.forEach(film.remove);
    followers.delete(element);
    moving.delete(element);
  }

  /**
   * Reads the layout of one element. One that was not there before starts at its place, without a way. What lies in a closing branch goes
   * with it and has no place of its own any more, so it is not there either when the branch opens elsewhere.
   */
  function readOne(element: HTMLElement, follower: Follower, spring?: FilmValueOptions): void {
    const wasLaidOut = follower.isLaidOut;
    follower.isLaidOut = isStaying(element);
    if (!follower.isLaidOut) return;

    const { left, top } = layoutIn(root, element);
    const width = element.offsetWidth;
    const laid: Record<Side, number> = {
      x: isRtl ? left + width : left,
      y: top,
      width,
      height: element.offsetHeight,
      size: follower.values.size ? laidWidthOf(element) : width,
    };
    for (const side in follower.values) {
      const value = follower.values[side as Side]!;
      if (spring && Math.abs(value.goal - laid[side as Side]) > PRECISION) Object.assign(value, spring);
      value.goal = laid[side as Side];
      value.laid = undefined;
      if (wasLaidOut) continue;
      value.place = value.goal;
      value.speed = 0;
    }
  }

  /** Tells the film where the layout of the way has everything, and gives some of it another goal. */
  function readAgain(aimOf: (element: HTMLElement) => Aim): void {
    for (const [element, { values, isLaidOut }] of followers) {
      const value = values.y;
      if (!value || !isLaidOut) continue;
      const { top } = layoutIn(root, element);
      const aim = aimOf(element);
      if (aim !== "rest") value.goal = top;
      if (aim === "still") Object.assign(value, { place: top, speed: 0 });
      value.laid = Math.abs(top - value.goal) > PRECISION ? top : undefined;
    }
  }

  /** Finds the value of the next element around a follower that travels along the same axis. */
  function valueAround(follower: Follower, side: "x" | "y"): FilmValue | undefined {
    for (let around = followerAround(follower); around; around = followerAround(around))
      if (around.values[side]) return around.values[side];
  }

  /** Finds the follower around another one. */
  const followerAround = ({ inside }: Follower): Follower | undefined =>
    inside ? followers.get(inside) : undefined;

  /** Tells where an element stands inside the next one that travels. Along an axis it does not follow it is carried. */
  const placeInside = (follower: Follower, side: "x" | "y"): number => {
    const value = follower.values[side];
    return value ? value.place - (valueAround(follower, side)?.place ?? 0) : 0;
  };

  /** Tells whether a value still has a way to go. */
  const isOnWay = (value: FilmValue | undefined): boolean =>
    !!value && (value.speed !== 0 || Math.abs(value.place - value.goal) > PRECISION);

  /** Tells whether an element is on its way, or something around it that it has to make up for. */
  const isAway = (follower: Follower): boolean =>
    follower.isLaidOut &&
    (Object.values(follower.values).some(isOnWay) ||
      AXES.some((side) => follower.values[side] && isOnWay(valueAround(follower, side))));

  /** Puts every element that was on its way when the film began. */
  function draw(put: Put): void {
    for (const element of moving) {
      const follower = followers.get(element);
      if (!follower) continue;
      const { width, height, size } = follower.values;
      put(element, {
        x: placeInside(follower, "x"),
        y: placeInside(follower, "y"),
        scaleX: width && width.place - follower.cut * 2,
        scaleY: height?.place,
        width: size?.place,
      });
    }
  }

  return {
    add,
    remove,
    /** Reads all elements in one go, before anything is written. */
    read(spring) {
      isRtl = getComputedStyle(root).direction === "rtl";
      followers.forEach((follower, element) => readOne(element, follower, spring));
    },
    /** Reads these elements anew, without a way from where they were. */
    arrive(elements) {
      for (const element of elements as Iterable<HTMLElement>) {
        const follower = followers.get(element);
        if (!follower) continue;
        follower.isLaidOut = false;
        readOne(element, follower);
      }
    },
    readAgain,
    /** Picks the elements that the next pictures are about. */
    pick() {
      moving.clear();
      for (const [element, follower] of followers) if (isAway(follower)) moving.add(element);
    },
    draw,
    /** Finds the value of one side of an element. */
    valueOf: (element, side) => followers.get(element)?.values[side],
  };
}
