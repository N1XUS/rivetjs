// Small parts with weight: sparks that are thrown, slowed by the air, pulled down, turned and bounced off the floor and the walls of
// their room, and dust that falls through it. A flight is worked out once and handed to the browser as one animation per spark, so
// nothing runs in script while they fly. Nothing here knows a colour, a shape or a component.
import { prefersStill } from "../loop.ts";

/** One spark at the moment it is thrown. Pixels and seconds; y grows downwards. */
export interface Spark {
  x: number;
  y: number;
  /** Pixels per second. */
  vx: number;
  vy: number;
  /** Side of its box. Small ones are slowed more by the air. */
  size: number;
  /** Degrees per second. */
  spin?: number;
  /** Degrees at the start. */
  turn?: number;
  /** Seconds until it is gone. */
  life: number;
  color?: string;
  /** Comes out of a point instead of being there at its full size. */
  grows?: boolean;
  /** Seconds before it is let go. */
  delay?: number;
}

/** What sparks bounce off, in the pixels of the layer they fly in. */
export interface SparkRoom {
  left: number;
  right: number;
  floor: number;
}

const GRAVITY = 720;
const FRAMES = 60;
/** Half of a star reaches less far than half of its box. */
const REACH = 0.42;
/** The last part of its life a spark gets smaller. */
const FADE = 0.72;
const MOST = 60;

/** The way of one spark as keyframes, 60 per second. */
export function sparkPath(spark: Spark, room: SparkRoom): Keyframe[] {
  let { x, y, vx, vy, spin = 0, turn = 0 } = spark;
  const half = spark.size * REACH;
  const air = Math.exp(-(1 + 9 / spark.size) / FRAMES);
  const count = Math.max(1, Math.round(spark.life * FRAMES));
  const frames: Keyframe[] = [];
  for (let i = 0; i <= count; i++) {
    const share = i / count;
    const born = spark.grows ? Math.min(1, 0.15 + i / 8) : 1;
    const left = share > FADE ? 1 - ((share - FADE) / (1 - FADE)) ** 2 : 1;
    // Never 0: Safari takes the angle out of a matrix without size.
    const scale = born * Math.max(0.001, left);
    frames.push({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})` });
    vx *= air;
    vy = vy * air + GRAVITY / FRAMES;
    spin *= Math.exp(-0.9 / FRAMES);
    x += vx / FRAMES;
    y += vy / FRAMES;
    turn += spin / FRAMES;
    if (y > room.floor - half && vy > 0) {
      y = room.floor - half;
      vy = vy < 46 ? 0 : -vy * 0.52;
      vx *= 0.78;
      // It rolls: the ground turns it.
      spin = spin * 0.35 + (vx / half) * 26;
    }
    if ((x < room.left + half && vx < 0) || (x > room.right - half && vx > 0)) {
      x = Math.min(Math.max(x, room.left + half), room.right - half);
      vx *= -0.6;
      spin *= -0.7;
    }
  }
  return frames;
}

export interface BurstOptions {
  colors: readonly string[];
  /** @default 18 */
  count?: number;
  /** Speed to the side of what they come from, in pixels per second. */
  push?: number;
  /** Where most of them go: -1 to the left, 1 to the right. @default -1 */
  side?: -1 | 1;
  /** Seconds. */
  delay?: number;
}

/** Sparks thrown up out of one point, most of them to one side. */
export function sparkBurst(x: number, y: number, { colors, count = 18, push = 0, side = -1, delay = 0 }: BurstOptions): Spark[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((-168 + ((i + Math.random()) / count) * 128) * Math.PI) / 180;
    const speed = 170 + Math.random() * 270;
    const across = Math.cos(angle) * speed;
    return {
      x,
      y,
      vx: -side * across * (across < 0 ? 1.7 : 0.8) + push,
      vy: Math.sin(angle) * speed,
      size: 9 + Math.random() ** 2 * 12,
      spin: (Math.random() - 0.5) * 1100,
      turn: Math.random() * 90,
      life: 1.1 + Math.random() * 0.8,
      color: colors[i % colors.length]!,
      grows: true,
      delay: delay + Math.random() * 0.06,
    };
  });
}

/**
 * Lets the sparks fly in `layer`, an element of the app that covers the room and takes no pointer. `shape` is copied for each of them.
 * Nothing happens for somebody who asked for less motion.
 */
export function throwSparks(layer: HTMLElement, sparks: readonly Spark[], room: SparkRoom, shape: Element): void {
  if (prefersStill() || layer.childElementCount > MOST) return;
  for (const spark of sparks) {
    const node = shape.cloneNode(true) as HTMLElement;
    node.removeAttribute("id");
    node.setAttribute("aria-hidden", "true");
    node.style.cssText = `position:absolute;left:0;top:0;width:${spark.size}px;height:${spark.size}px;margin:${-spark.size / 2}px;opacity:1;color:${spark.color ?? "currentColor"}`;
    layer.append(node);
    const flight = node.animate(sparkPath(spark, room), {
      duration: Math.round(spark.life * FRAMES) * (1000 / FRAMES),
      delay: (spark.delay ?? 0) * 1000,
      fill: "both",
    });
    flight.onfinish = flight.oncancel = () => node.remove();
  }
}

export interface DustOptions {
  colors: readonly string[];
  /** @default 46 */
  count?: number;
}

/**
 * Dust that falls through `layer` until the returned function is called. Near grains are larger, brighter and quicker. It stands while
 * the layer is out of view. Somebody who asked for less motion sees none.
 */
export function letDustFall(layer: HTMLElement, { colors, count = 46 }: DustOptions): () => void {
  if (prefersStill()) return () => {};
  const { offsetWidth: width, offsetHeight: height } = layer;
  const grains: HTMLElement[] = [];
  for (let i = 0; i < count; i++) {
    const near = Math.random() ** 1.6;
    const size = Math.round(2 + near * 4) / 2;
    const time = 11_000 - near * 5_200;
    const sway = 5 + near * 11;
    const light = 0.35 + near * 0.6;
    const grain = layer.ownerDocument.createElement("i");
    grain.style.cssText = `position:absolute;top:0;left:${(((i + Math.random()) / count) * width).toFixed(1)}px;width:${size}px;height:${size}px;border-radius:50%;background:${colors[i % colors.length]}`;
    layer.append(grain);
    grains.push(grain);
    grain.animate(
      [
        { translate: "0 -6px", opacity: 0 },
        { opacity: light, offset: 0.12 },
        { opacity: light, offset: 0.7 },
        { translate: `0 ${height + 6}px`, opacity: 0 },
      ],
      { duration: time, delay: -Math.random() * time, iterations: Infinity },
    );
    grain.animate([{ transform: `translateX(${-sway}px)` }, { transform: `translateX(${sway}px)` }], {
      duration: 2200 + Math.random() * 2200,
      delay: -Math.random() * 4000,
      iterations: Infinity,
      direction: "alternate",
      easing: "ease-in-out",
    });
  }
  const view = new IntersectionObserver(([entry]) => {
    for (const grain of grains) for (const motion of grain.getAnimations()) entry!.isIntersecting ? motion.play() : motion.pause();
  });
  view.observe(layer);
  return () => {
    view.disconnect();
    for (const grain of grains) grain.remove();
  };
}
