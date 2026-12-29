/** Milliseconds between two pictures of a track. */
export const FRAME = 1000 / 60;
/** A second and a half: a spring that needs longer is cut to its goal. */
const LONGEST = 90;
/** Steps of the spring between two pictures; fewer make a stiff spring shake. */
const STEPS = 4;

/** One number that moves: the width of the menu, how far a branch is open. */
export interface FilmValue {
  /** Where it stands at the moment, in its own unit. */
  place: number;
  /** Units per second it moves with at the moment. */
  speed: number;
  /** Where the spring pulls it to, and what the page is laid out for. */
  goal: number;
  /** Where the page has it laid out during the way, when that is not the goal: a group without room gives its room back only at the end. */
  laid?: number;
  /** Pull of the spring towards the goal. */
  stiffness: number;
  /** Brake of the spring, against swinging past the goal. */
  damping: number;
  /** Differences below this are not seen: 0.05 for pixels, 0.002 for shares. */
  precision: number;
  /** Seconds it still stands before it starts, for cascades. */
  wait: number;
  /** Place where a finger holds it; it neither springs nor settles then. */
  pin?: number;
}

/** Springs and starting place of a new value. */
export interface FilmValueOptions {
  /** Pull of the spring towards the goal. @default 300 */
  stiffness?: number;
  /** Brake of the spring, against swinging past the goal. @default 34 */
  damping?: number;
  /** Differences below this are not seen. @default 0.002 */
  precision?: number;
}

/** The whole way of one value, worked out before it is shown. */
export interface Track {
  /** Its place on every picture, the last one is exactly the goal. */
  places: number[];
  /** Its speed on every picture, for turning around halfway. */
  speeds: number[];
}

/** Creates a value that rests at the given place. */
export function createFilmValue(place: number, options: FilmValueOptions = {}): FilmValue {
  const { stiffness = 300, damping = 34, precision = 0.002 } = options;
  return { place, speed: 0, goal: place, stiffness, damping, precision, wait: 0 };
}

/** Tells where a value ends up: under the finger, or at its goal. */
export const endOf = (value: FilmValue): number => value.pin ?? value.goal;

/** Runs the spring of a value ahead and notes every picture on the way. */
export function trackOf(value: FilmValue): Track {
  const end = endOf(value);
  const { stiffness, damping, precision } = value;
  const step = FRAME / 1000 / STEPS;
  let { place, speed, wait } = value;
  const track: Track = { places: [place], speeds: [speed] };

  for (let picture = 0; picture < LONGEST; picture++) {
    if (wait > 0) wait -= FRAME / 1000;
    else {
      if (Math.abs(speed) < precision * 8 && Math.abs(place - end) < precision) break;
      for (let i = 0; i < STEPS; i++) {
        speed += (-stiffness * (place - end) - damping * speed) * step;
        place += speed * step;
      }
    }
    track.places.push(place);
    track.speeds.push(speed);
  }
  return finish(track, end);
}

/** Makes the last picture of a track stand exactly at the end. */
function finish(track: Track, end: number): Track {
  const last = track.places.length - 1;
  if (last === 0 && track.places[0] !== end) return { places: [track.places[0]!, end], speeds: [0, 0] };
  track.places[last] = end;
  track.speeds[last] = 0;
  return track;
}

/** Puts a value where its track is after some milliseconds, with the speed it has there. */
export function moveAlong(value: FilmValue, track: Track, ms: number): void {
  const picture = ms / FRAME;
  value.place = between(track.places, picture);
  value.speed = between(track.speeds, picture);
  value.wait = Math.max(0, value.wait - ms / 1000);
}

/** Puts a value at its end, where it stands still. */
export function putAtEnd(value: FilmValue): void {
  value.place = endOf(value);
  value.speed = 0;
  value.wait = 0;
}

/** Reads a list of numbers at a place between two of them. */
function between(list: readonly number[], at: number): number {
  const last = list.length - 1;
  const index = Math.min(Math.floor(at), last);
  const from = list[index]!;
  return from + (list[Math.min(index + 1, last)]! - from) * (at - Math.floor(at));
}
