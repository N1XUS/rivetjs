import { moveOn, moving, put, type Moving } from "../effects/moving.ts";
import { clamp, reducesMotion, resist } from "../gestures/index.tsx";
import { EDGE, SLOT } from "./scale.ts";
import type { CandleSeries } from "./series.ts";

/** Pixels of the narrowest candle on screen. */
const NARROW = 3;
/** Pixels of the widest candle on screen. */
const WIDE = 40;
/** A throw slower than this, in pixels per second, has ended. */
const SLOWEST = 14;

/** Stiffness and damping of a spring. */
type Spring = Pick<Moving, "stiffness" | "damping">;

/** Candles that join, and the zoom that goes with it. */
const JOIN: Spring = { stiffness: 95, damping: 19.5 };
/** The way to a new candle. */
const FOLLOW: Spring = { stiffness: 160, damping: 24 };
/** The way back from beyond the first or the last candle. */
const BACK: Spring = { stiffness: 150, damping: 24 };

/** Which part of the candles is on screen, and how large. Places are counted in base candles. */
export interface ChartView {
  /** How many base candles one candle on screen joins. */
  size: number;
  /** The smaller size while candles join or come apart, else the same as `size`. */
  fine: number;
  /** The larger size while candles join or come apart, else the same as `size`. */
  coarse: number;
  /** How far the smaller candles are joined, from 0 to 1. */
  joined: Moving;
  /** The logarithm of pixels per base candle. */
  scale: Moving;
  /** The base candle at the right edge of the plot. */
  right: Moving;
  /** 0 for candles, 1 for the line. */
  line: Moving;
  /** Whether it stays with the newest candle. */
  follows: boolean;
  /** Base candles per second of a throw, 0 without one. */
  speed: number;
  /** Width of the whole canvas in pixels. */
  width: number;
  /** Height of the whole canvas in pixels. */
  height: number;
  /** Pixels that one base candle takes now. */
  pixels(): number;
  /** Pixels from the left edge to the prices. */
  plotWidth(): number;
  /** The furthest place to the right, for this many pixels per candle. */
  newest(perCandle?: number): number;
  /** The furthest place to the left, for this many pixels per candle. */
  oldest(perCandle?: number): number;
  /** One frame of everything that moves. Returns whether it goes on. */
  step(seconds: number): boolean;
  /** Stops whatever moves the candles to the side. */
  hold(): void;
  /** Goes back to the newest candle. */
  goToNewest(spring?: Spring): void;
  /** Stands at the newest candle at once. */
  jumpToNewest(): void;
  /** Goes where a finger pulls it, with resistance beyond both ends. */
  pull(at: number): void;
  /** A finger let go with this speed, in base candles per second. */
  release(speed: number): void;
  /** Moves it at once, not beyond the ends. */
  scrollTo(at: number): void;
  /** Moves it at once so that this place is on screen. */
  reveal(at: number): void;
  /** Zooms at once so that the place `at` stands `x` pixels from the left. */
  zoomAround(perCandle: number, at: number, x: number): void;
  /** Zooms about the middle, or about the newest candle while it follows that. */
  zoomBy(by: number): void;
  /** Joins candles into another size, or lets them come apart. */
  resizeCandles(size: number): void;
}

/** What the view starts from. */
interface ViewStart {
  /** The candles that are looked at. */
  series: CandleSeries;
  /** How many base candles one candle joins. */
  size: number;
  /** Whether it starts with a line. */
  isLine: boolean;
  /** Asks for a frame when nothing was moving. */
  wake: () => void;
}

/** Creates the view, which starts at the newest candle. */
export function createView({ series, size, isLine, wake }: ViewStart): ChartView {
  /** Lets it glide to a place, from the speed it has already. */
  const goTo = (at: number, spring: Spring, from = 0): void => {
    const { right } = view;
    view.speed = 0;
    right.to = at;
    right.speed = from;
    Object.assign(right, spring);
    if (reducesMotion()) put(right, at);
    wake();
  };
  /** From now on it stays with the newest candle, if that one is on screen. */
  const followIfNewest = (): void => {
    view.follows = view.right.at > series.base.length - 2;
  };
  /** One frame of all springs. Returns whether one of them goes on. */
  const stepSprings = (seconds: number): boolean => {
    const isStill = reducesMotion();
    let goesOn = false;
    for (const [value, precision] of springs) {
      if (isStill) put(value, value.to);
      else if (moveOn(value, seconds, precision)) goesOn = true;
    }
    return goesOn;
  };
  /** One frame of a throw: friction slows it down, at either end a spring takes over with the speed that is left. */
  const stepThrow = (seconds: number): void => {
    view.speed *= Math.exp(-2.4 * seconds);
    const next = view.right.at + view.speed * seconds;
    const [from, to] = [view.oldest(), view.newest()];
    if (next < from || next > to) {
      view.follows = next > to;
      goTo(clamp(next, from, to), BACK, view.speed);
    } else if (Math.abs(view.speed * view.pixels()) < SLOWEST) {
      view.speed = 0;
      followIfNewest();
    } else put(view.right, next);
  };

  const view: ChartView = {
    size,
    fine: size,
    coarse: size,
    joined: moving(0, JOIN.stiffness, JOIN.damping),
    scale: moving(Math.log(SLOT / size), JOIN.stiffness, JOIN.damping),
    right: moving(series.base.length + EDGE.gap / (SLOT / size), FOLLOW.stiffness, FOLLOW.damping),
    line: moving(isLine ? 1 : 0, 190, 27),
    follows: true,
    speed: 0,
    width: 0,
    height: 0,
    pixels: () => Math.exp(view.scale.at),
    plotWidth: () => view.width - EDGE.right,
    newest: (perCandle = view.pixels()) => series.base.length + EDGE.gap / perCandle,
    oldest: (perCandle = view.pixels()) => Math.min(view.newest(perCandle), view.plotWidth() / perCandle),
    step(seconds) {
      const isMoving = stepSprings(seconds);
      const { fine, coarse, joined, speed } = view;
      if (!isMoving && fine !== coarse && joined.at === joined.to) {
        view.fine = view.coarse = view.size;
        put(joined, 0);
      }
      if (speed) stepThrow(seconds);
      return isMoving || speed !== 0;
    },
    hold() {
      view.speed = 0;
      put(view.right, view.right.at);
    },
    goToNewest(spring = FOLLOW) {
      goTo(view.newest(Math.exp(view.scale.to)), spring);
    },
    jumpToNewest() {
      put(view.right, view.newest());
    },
    pull(at) {
      const [from, to] = [view.oldest(), view.newest()];
      const limit = (view.plotWidth() / view.pixels()) * 0.4;
      const end = clamp(at, from, to);
      put(view.right, at === end ? at : end + resist(at - end, limit));
      wake();
    },
    release(speed) {
      view.speed = speed;
      const { at } = view.right;
      const [from, to] = [view.oldest(), view.newest()];
      if (at < from || at > to) {
        view.follows = at > to;
        goTo(clamp(at, from, to), BACK, speed);
      } else followIfNewest();
      wake();
    },
    scrollTo(at) {
      view.speed = 0;
      put(view.right, clamp(at, view.oldest(), view.newest()));
      followIfNewest();
      wake();
    },
    reveal(at) {
      const shown = view.plotWidth() / view.pixels();
      const room = 24 / view.pixels();
      const { right } = view;
      const [from, to] = [right.at - shown + room, right.at - room];
      if (at < from) put(right, Math.max(view.oldest(), at + shown - room));
      else if (at > to) put(right, Math.min(view.newest(), at + room));
      view.speed = 0;
      followIfNewest();
    },
    zoomAround(wanted, at, x) {
      const perCandle = clamp(wanted, NARROW / view.size, WIDE / view.size);
      put(view.scale, Math.log(perCandle));
      const right = at + (view.plotWidth() - x) / perCandle;
      put(view.right, clamp(right, view.oldest(perCandle), view.newest(perCandle)));
      followIfNewest();
      view.speed = 0;
      wake();
    },
    zoomBy(by) {
      const { follows, right, scale, size: joinedBy } = view;
      const before = Math.exp(scale.to);
      const next = clamp(before * by, NARROW / joinedBy, WIDE / joinedBy);
      const middle = right.to - view.plotWidth() / before / 2;
      const [from, to] = [view.oldest(next), view.newest(next)];
      scale.to = Math.log(next);
      goTo(follows ? to : clamp(middle + view.plotWidth() / next / 2, from, to), JOIN);
    },
    resizeCandles(next) {
      const { fine, coarse, follows, joined, right, scale } = view;
      const isJoining = next > view.size;
      if (fine === coarse) {
        view.fine = isJoining ? view.size : next;
        view.coarse = isJoining ? next : view.size;
        put(joined, isJoining ? 0 : 1);
      } else if (isJoining) view.coarse = next;
      else view.fine = next;
      // Asked again halfway, it goes on or turns around from there.
      joined.to = isJoining ? 1 : 0;
      const middle = right.at - view.plotWidth() / view.pixels() / 2;
      const perCandle = SLOT / next;
      const newest = view.newest(perCandle);
      const kept = Math.max(view.oldest(perCandle), middle + view.plotWidth() / perCandle / 2);
      view.size = next;
      scale.to = Math.log(perCandle);
      goTo(follows ? newest : Math.min(newest, kept), JOIN);
    },
  };
  /** Everything that moves by a spring, with the distance at which it has arrived. */
  const springs = [
    [view.joined, 0.002],
    [view.scale, 0.001],
    [view.right, 0.01],
    [view.line, 0.004],
  ] as const;
  return view;
}
