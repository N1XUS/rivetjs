import { clamp } from "../gestures/utils.ts";
import { createSizes } from "./resized.ts";
import {
  FRAME,
  createFilmValue,
  moveAlong,
  putAtEnd,
  trackOf,
  type FilmValue,
  type FilmValueOptions,
  type Track,
} from "./track.ts";

/** Safari paints a picture or two before a motion starts while a finger scrolls, so the start pose stays this long. */
const START_PICTURES = 4;

/** Where one element stands. Only differences count, so any fixed point will do as zero. */
export interface Place {
  /** Pixels from the left of that point. @default 0 */
  x?: number;
  /** Pixels below that fixed point. @default 0 */
  y?: number;
  /** Its width in any unit, also in pixels. @default 1 */
  scaleX?: number;
  /** Its height in any unit, also in pixels. @default 1 */
  scaleY?: number;
  /** Its real width in pixels: it is laid out anew for every picture, so only for the few things that must not be scaled. */
  width?: number;
  /** Opacity from 0 to 1; left out, the script does not touch it. */
  opacity?: number;
}

/** Tells where an element, or one of its pseudo elements, stands; what several calls tell of it adds up. Scaled ones need `transform-origin` at their start. */
export type Put = (
  element: HTMLElement | null | undefined,
  place: Place,
  pseudo?: "::before" | "::after",
) => void;

/** Every element of a film with its places, `""` stands for the element itself. */
type Picture = Map<HTMLElement, Record<string, Place>>;

/** What a film needs from the thing it moves. */
export interface FilmOptions {
  /** Puts every element that can move where it stands for the present values. */
  draw: (put: Put) => void;
  /** Called when everything arrived, not when something else took over. */
  onRest?: () => void;
  /** Tells whether everything goes to its end at once. */
  isStill?: () => boolean;
}

/** Springs that are run ahead and played by the browser as transform and opacity. */
export interface Film {
  /** Makes a value of this film, or gives back the one with this name. */
  value(name: string, place: number, options?: FilmValueOptions): FilmValue;
  /** Gives all values, to move them together. */
  values(): Iterable<FilmValue>;
  /** Forgets a value, for a part that left the page. */
  remove(name: string): void;
  /** Brings all values to what is seen at this moment; call it before setting goals. */
  catchUp(): void;
  /** Gives back the widths it holds. Call it after `catchUp` and before the layout is read; the next picture holds them again. */
  loosen(): void;
  /** Starts the way to the goals from where everything stands. */
  play(): void;
  /** Stops everything where it is seen, for a finger that takes over. Goals stay, because the layout does. */
  hold(): void;
  /** Draws the present values at once, while a finger moves them. */
  show(): void;
  /** Goes to the end at once and hands the drawing back to the stylesheet. */
  settle(): void;
  /** Stops everything and removes what it wrote. */
  destroy(): void;
  /** Whether the browser is playing a way at the moment. */
  readonly isPlaying: boolean;
}

/** Compares two numbers that may be left out, within a limit nobody sees. */
const isSame = (a: number | undefined, b: number | undefined, fallback: number, limit: number): boolean =>
  Math.abs((a ?? fallback) - (b ?? fallback)) <= limit;

/** Writes a place as the text of a `transform`. */
const transformOf = ({ x = 0, y = 0, scaleX = 1, scaleY = 1 }: Place): string =>
  `translate(${+x.toFixed(2)}px, ${+y.toFixed(2)}px) scale(${+scaleX.toFixed(4)}, ${+scaleY.toFixed(4)})`;

/** Writes an opacity that stays between 0 and 1. */
const opacityOf = ({ opacity = 1 }: Place): number => +clamp(opacity, 0, 1).toFixed(3);

/** The least size something is divided by: a part may be nothing wide at its end. */
const LEAST = 0.001;

/** Tells how far a place is from the one the stylesheet has for it. */
const seenFrom = (laid: Place = {}, place: Place): Place => ({
  x: (place.x ?? 0) - (laid.x ?? 0),
  y: (place.y ?? 0) - (laid.y ?? 0),
  scaleX: (place.scaleX ?? 1) / Math.max(LEAST, laid.scaleX ?? 1),
  scaleY: (place.scaleY ?? 1) / Math.max(LEAST, laid.scaleY ?? 1),
  width: place.width,
  opacity: place.opacity,
});

/** Tells whether an element travels or changes size on its way. */
const moves = (way: readonly Place[]): boolean =>
  way.some(
    (place) =>
      !isSame(place.x, way[0]!.x, 0, 0.05) ||
      !isSame(place.y, way[0]!.y, 0, 0.05) ||
      !isSame(place.scaleX, way[0]!.scaleX, 1, 0.0005) ||
      !isSame(place.scaleY, way[0]!.scaleY, 1, 0.0005),
  );

/** Tells whether an element gets paler or stronger on its way. */
const fades = (way: readonly Place[]): boolean =>
  way[0]!.opacity !== undefined &&
  way.some((place) => Math.abs(opacityOf(place) - opacityOf(way[0]!)) > 0.004);

/**
 * Moves many parts of one thing together. The goals are what the page is laid out for; `draw` tells where each part stands for any values
 * between, and the film writes the difference. At the end nothing is left on the elements, so an end can never look different from the
 * stylesheet.
 */
export function createFilm({ draw, onRest, isStill }: FilmOptions): Film {
  const values = new Map<string, FilmValue>();
  const touched = new Set<HTMLElement>();
  let tracks: Map<string, Track> | undefined;
  let animations: Animation[] = [];
  /** Those of the animations that hold a width. */
  let widening: Animation[] = [];
  const sizes = createSizes();
  /** The animation that tells the time, already read in this task: a second read would put old places over new ones. */
  let timeRead: Animation | undefined;

  /** Notes where every element stands for the present values. */
  function takePicture(): Picture {
    const picture: Picture = new Map();
    draw((element, place, pseudo) => {
      if (!element) return;
      const parts = picture.get(element) ?? {};
      // One part may move an element and another one fade it.
      parts[pseudo ?? ""] = { ...parts[pseudo ?? ""], ...place };
      picture.set(element, parts);
    });
    return picture;
  }

  /** Notes where every element stands in the layout, which is made for the goals but for what is laid out elsewhere until the end. */
  function takeLaidPicture(): Picture {
    const places = [...values.values()].map((value) => value.place);
    for (const value of values.values()) value.place = value.laid ?? value.goal;
    const picture = takePicture();
    [...values.values()].forEach((value, i) => (value.place = places[i]!));
    return picture;
  }

  /** Draws the present values with inline styles. */
  function write(laid = takeLaidPicture()): void {
    for (const [element, parts] of takePicture()) {
      if (!parts[""]) continue;
      const place = seenFrom(laid.get(element)?.[""], parts[""]);
      touched.add(element);
      element.style.transform = transformOf(place);
      if (place.opacity !== undefined) element.style.opacity = String(opacityOf(place));
      if (place.width !== undefined) sizes.put(element, place.width);
    }
  }

  /** Hands the drawing back to the stylesheet. */
  function clear(): void {
    for (const element of touched) element.style.transform = element.style.opacity = "";
    touched.clear();
    sizes.clear();
  }

  /** Lets the layout have its own widths again. */
  function loosen(): void {
    for (const animation of widening) {
      animation.onfinish = null;
      animation.cancel();
    }
    widening = [];
    sizes.clear();
  }

  /** Ends what the browser plays, without telling anybody. */
  function drop(): void {
    for (const animation of animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations = [];
    widening = [];
    tracks = undefined;
  }

  /** Brings all values to what is seen now, once per task. */
  function catchUp(): void {
    const clock = animations[0];
    if (!clock || !tracks || timeRead === clock) return;
    timeRead = clock;
    queueMicrotask(() => (timeRead = undefined));
    const ms = Number(clock.currentTime ?? 0);
    for (const [name, track] of tracks) {
      const value = values.get(name);
      if (value) moveAlong(value, track, ms);
    }
  }

  /** Goes to the end at once. */
  function settle(): void {
    drop();
    for (const value of values.values()) putAtEnd(value);
    rest();
  }

  /** Leaves the end to the stylesheet, except while a finger holds something. */
  function rest(): void {
    if ([...values.values()].some((value) => value.pin !== undefined)) write();
    else clear();
  }

  /** Draws every picture of the way and sorts them by element. */
  function wayOfEach(length: number, laid: Picture): Map<HTMLElement, Record<string, Place[]>> {
    const ways = new Map<HTMLElement, Record<string, Place[]>>();
    const now = new Map([...values].map(([name, value]) => [name, value.place]));
    for (let i = 0; i < length; i++) {
      for (const [name, track] of tracks!)
        values.get(name)!.place = track.places[Math.min(i, track.places.length - 1)]!;
      for (const [element, parts] of takePicture()) {
        const way = ways.get(element) ?? {};
        for (const pseudo in parts)
          (way[pseudo] ??= []).push(seenFrom(laid.get(element)?.[pseudo], parts[pseudo]!));
        ways.set(element, way);
      }
    }
    for (const [name, place] of now) values.get(name)!.place = place;
    return ways;
  }

  /** Gives the browser the way of one element, if anything on it is seen. */
  function animate(element: HTMLElement, way: readonly Place[], pseudoElement: string): void {
    const frames: PropertyIndexedKeyframes = {};
    if (moves(way)) frames.transform = way.map(transformOf);
    if (fades(way)) frames.opacity = way.map(opacityOf);
    const options: KeyframeAnimationOptions = { duration: (way.length - 1) * FRAME, easing: "linear" };
    if (pseudoElement) options.pseudoElement = pseudoElement;
    if (frames.transform || frames.opacity) animations.push(element.animate(frames, options));
    if (way[0]!.width === undefined) return;
    // On its own, so that the browser can still play the rest without the script.
    const widths = sizes.framesOf(
      element,
      way.map((place) => place.width!),
    );
    if (widths) widening.push(element.animate(widths, options));
  }

  /** Puts the end under the running motion, a few pictures after its start. */
  function writeEndLater(clock: Animation, pictures = START_PICTURES): void {
    if (animations[0] !== clock) return;
    if (pictures > 0) requestAnimationFrame(() => writeEndLater(clock, pictures - 1));
    else rest();
  }

  /** Everything stands at its end now. */
  function arrive(): void {
    settle();
    onRest?.();
  }

  /** Starts the way to the goals. */
  function play(): void {
    catchUp();
    if (isStill?.()) return arrive();
    drop();
    const next = new Map([...values].map(([name, value]) => [name, trackOf(value)]));
    const length = Math.max(1, ...[...next.values()].map((track) => track.places.length));
    if (length === 1) return arrive();

    tracks = next;
    const laid = takeLaidPicture();
    const ways = wayOfEach(length, laid);
    write(laid);
    for (const [element, parts] of ways) for (const pseudo in parts) animate(element, parts[pseudo]!, pseudo);
    animations.push(...widening);
    const clock = animations[0];
    if (!clock) return arrive();
    clock.onfinish = arrive;
    writeEndLater(clock);
  }

  /** Makes a value, or finds the one with this name. */
  function valueOf(name: string, place: number, options?: FilmValueOptions): FilmValue {
    const value = values.get(name) ?? createFilmValue(place, options);
    values.set(name, value);
    return value;
  }

  /** Stops everything where it is seen. */
  function hold(): void {
    catchUp();
    drop();
    for (const value of values.values()) value.speed = value.wait = 0;
    write();
  }

  /** Draws what a finger has set. */
  function show(): void {
    drop();
    write();
  }

  /** Leaves the page as if there had been no film. */
  function destroy(): void {
    drop();
    clear();
    values.clear();
  }

  return {
    value: valueOf,
    /** Gives all values in the order they were made. */
    values: () => values.values(),
    /** Forgets a value whose part left the page. */
    remove: (name) => void values.delete(name),
    catchUp,
    loosen,
    play,
    hold,
    show,
    settle,
    destroy,
    /** Tells whether the browser plays something at the moment. */
    get isPlaying() {
      return animations.length > 0;
    },
  };
}
