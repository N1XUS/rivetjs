import { createFilm, type Film, type Put } from "./film.ts";
import { createFollowers, type Followers } from "./follow.ts";
import { isStill } from "./still.ts";
import type { FilmValue, FilmValueOptions } from "./track.ts";

/** What moves besides the elements that follow the layout. */
export interface StagePart {
  /** Notes what only the layout before the change can tell. Called at the start of a way, not when places are taken as they are. */
  leave?: () => void;
  /** Writes into the page what the layout needs to know, for example where the mark lies. */
  prepare?: () => void;
  /** Reads from the page where its own values go. */
  read?: (spring?: FilmValueOptions) => void;
  /** Draws what no layout can tell, such as opacity. */
  draw?: (put: Put) => void;
  /** Tidies up when everything has arrived. */
  rest?: () => void;
}

/** A way between two layouts that somebody has in the hand. */
export interface Scrub {
  /** Puts everything at a share of the way: 0 is the layout it came from, 1 the other one. */
  to(share: number): void;
  /** Lets go. The layout must be the one it ends in; `speed` counts in ways per second. */
  release(speed: number): void;
}

/** The page of a shell with everything on it that can move. */
export interface Stage {
  /** The springs of this shell. */
  film: Film;
  /** The elements that follow their place in the layout. */
  followers: Followers;
  /** Adds something that draws itself. */
  add(part: StagePart): void;
  /** Goes from what is seen to the layout as it is now. */
  play(spring?: FilmValueOptions): void;
  /** Takes the layout as it is now, without a way. */
  jump(): void;
  /** Changes the layout and holds everything where it was, for a finger that leads it over. */
  scrub(change: () => void): Scrub;
  /** Whether a finger has everything in the hand, between `scrub` and the release. */
  readonly isHeld: boolean;
}

/**
 * Leads a page from one layout to the next. Whoever changes the layout does it with attributes and styles, all at once; the stage plays the
 * way there, or lets a finger move everything between the two.
 */
export function createStage(root: HTMLElement): Stage {
  const parts: StagePart[] = [];
  let isHeld = false;
  const film = createFilm({
    isStill: () => isStill(root),
    /** Draws the followed elements first, then what belongs to the parts. */
    draw(put) {
      followers.draw(put);
      for (const part of parts) part.draw?.(put);
    },
    onRest: tidy,
  });
  const followers = createFollowers(root, film);

  /** Lets every part give back what it took for the way. */
  function tidy(): void {
    for (const part of parts) part.rest?.();
  }

  /** Reads the present layout as the place where everything goes. */
  function read(spring?: FilmValueOptions): void {
    for (const part of parts) part.prepare?.();
    followers.read(spring);
    for (const part of parts) part.read?.(spring);
  }

  /** Goes from what is seen to the present layout. */
  function play(spring?: FilmValueOptions): void {
    film.catchUp();
    film.loosen();
    for (const part of parts) part.leave?.();
    read(spring);
    followers.pick();
    film.play();
  }

  /** Takes the present layout as it is. */
  function jump(): void {
    film.loosen();
    read();
    film.settle();
    tidy();
  }

  /** Gives every value the speed it has when the whole way goes at this speed. */
  function throwAll(
    starts: ReadonlyMap<FilmValue, number>,
    ends: ReadonlyMap<FilmValue, number>,
    speed: number,
  ): void {
    for (const [value, start] of starts) value.speed = ((ends.get(value) ?? start) - start) * speed;
  }

  /** Holds everything between the layout before a change and the one after it. */
  function scrub(change: () => void): Scrub {
    film.catchUp();
    film.loosen();
    const starts = new Map([...film.values()].map((value) => [value, value.place]));
    change();
    for (const part of parts) part.leave?.();
    read();
    for (const value of film.values()) if (!starts.has(value)) starts.set(value, value.place);
    const ends = new Map([...film.values()].map((value) => [value, value.goal]));
    followers.pick();
    film.show();
    isHeld = true;

    return {
      /** Moves everything along its own straight line. */
      to(share) {
        for (const [value, start] of starts)
          value.place = start + ((ends.get(value) ?? start) - start) * share;
        film.show();
      },
      /** Goes on from here to the layout that is there now. */
      release(speed) {
        isHeld = false;
        film.loosen();
        read();
        throwAll(starts, ends, speed);
        followers.pick();
        film.play();
      },
    };
  }

  /** Adds something that draws itself. */
  function add(part: StagePart): void {
    parts.push(part);
    part.prepare?.();
    part.read?.();
  }

  return {
    film,
    followers,
    add,
    play,
    jump,
    scrub,
    /** Tells whether a finger leads everything at the moment. */
    get isHeld() {
      return isHeld;
    },
  };
}
