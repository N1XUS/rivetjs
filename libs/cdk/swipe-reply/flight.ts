// The picked icon jumps off the bar in an arc, lands on the corner of the message with two hops, and the message gives a little.
// An icon this small needs real hops: a spring on its scale cannot be seen.
import { samplesDuration, springCurve } from "../gestures/index.tsx";

export interface ReactionFlight {
  badge: HTMLElement;
  /** What gives when the icon lands. */
  message: HTMLElement;
  /** The icon in the bar. */
  from: DOMRect;
  tick: (ms: number) => void;
  onRest: () => void;
}

const LANDING = 680;
const UP = "cubic-bezier(0.2, 0.7, 0.4, 1)";
const FALL = "cubic-bezier(0.5, 0, 0.9, 0.5)";
/** Squash, hop, squash less, small hop, settle: ms, y, scale x, scale y, tilt, the way to the next one. Rising slows, falling speeds up. */
const HOPS: readonly [number, number, number, number, number, string][] = [
  [0, 0, 1.2, 1.2, 0, UP],
  [55, 5, 1.5, 0.58, 0, UP],
  [125, -9, 0.84, 1.24, -14, UP],
  [215, -19, 1, 1, -6, FALL],
  [310, 0, 0.92, 1.12, 6, UP],
  [355, 4, 1.3, 0.74, 0, UP],
  [435, -7, 0.96, 1.06, 7, FALL],
  [515, 0, 1, 1, 0, UP],
  [550, 1.5, 1.12, 0.9, 0, UP],
  [LANDING, 0, 1, 1, 0, UP],
];
const GIVE: readonly [number, number, number][] = [
  [0, 0, 1],
  [60, 7, 0.95],
  [190, -2, 1.012],
  [310, 0, 1],
  [360, 3, 0.98],
  [470, -1, 1.004],
  [LANDING, 0, 1],
];
const SPARKS = 7;

const landing = (side: number, strength: number): Keyframe[] =>
  HOPS.map(([ms, y, sx, sy, tilt, easing]) => ({
    offset: ms / LANDING,
    easing,
    translate: `0 ${y}px`,
    scale: `${1 + (sx - 1) * strength} ${1 + (sy - 1) * strength}`,
    rotate: `${tilt * side}deg`,
  }));

export function flyReaction({ badge, message, from, tick, onRest }: ReactionFlight): void {
  const icon = badge.querySelector<SVGElement | HTMLElement>("svg") ?? badge;
  const spot = badge.querySelector<HTMLElement>("[data-reaction-spot]");
  const to = icon.getBoundingClientRect();
  const dx = from.x + from.width / 2 - to.x - to.width / 2;
  const dy = from.y + from.height / 2 - to.y - to.height / 2;
  const size = from.width / Math.max(1, to.width);
  const far = Math.hypot(dx, dy);
  const flight = 240 + far * 0.5;
  const lift = 26 + far * 0.12;
  const side = dx < 0 ? -1 : 1;
  const steps = 24;
  badge.setAttribute("data-reaction-landing", "");

  icon.animate(
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const along = 1 - (1 - t) ** 1.7;
      const arc = Math.sin(Math.PI * t);
      return { translate: `${dx * (1 - along)}px ${dy * (1 - t * t * (1.6 - 0.6 * t)) - lift * arc}px`, rotate: `${side * 24 * arc}deg` };
    }),
    { duration: flight },
  );
  const curve = springCurve();
  icon.animate(
    curve.map((share) => ({ scale: `${size + (1.2 - size) * share}` })),
    { duration: Math.min(flight, samplesDuration(curve)), fill: "forwards" },
  );
  icon.animate(landing(side, 1), { delay: flight, duration: LANDING });
  if (spot) {
    spot.animate(
      [
        { opacity: 0, scale: "0.3" },
        { opacity: 1, scale: "1.12" },
      ],
      { delay: flight - 90, duration: 90, easing: UP, fill: "backwards" },
    );
    spot.animate(landing(side, 0.6), { delay: flight, duration: LANDING });
  }
  const give = message.animate(
    GIVE.map(([ms, y, scale]) => ({ offset: ms / LANDING, easing: UP, translate: `0 ${y}px`, scale: `${scale}` })),
    { delay: flight, duration: LANDING },
  );

  const sparks = Array.from({ length: SPARKS }, (_, i) => {
    const spark = badge.ownerDocument.createElement("span");
    spark.setAttribute("data-reaction-spark", "");
    spark.setAttribute("aria-hidden", "true");
    const angle = (i / SPARKS) * Math.PI * 2 + 0.4;
    const reach = 20 + (i % 3) * 5;
    const at = (distance: number, drop = 0): string => `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance + drop}px)`;
    badge.append(spark);
    spark.animate(
      [
        { opacity: 0, transform: `${at(9)} scale(1)` },
        { opacity: 1, transform: `${at(reach * 0.8)} scale(0.9)`, offset: 0.5 },
        { opacity: 0, transform: `${at(reach, 4)} scale(0.2)` },
      ],
      { delay: flight, duration: 460, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", fill: "both" },
    );
    return spark;
  });

  const timers = [setTimeout(() => tick(14), flight), setTimeout(() => tick(5), flight + 330)];
  void give.finished
    .catch(() => timers.forEach(clearTimeout))
    .then(() => {
      for (const spark of sparks) spark.remove();
      for (const animation of icon.getAnimations()) animation.cancel();
      badge.removeAttribute("data-reaction-landing");
      onRest();
    });
}

/** The reaction that goes: a copy fades out while the app takes the real one away. */
export function sendOff(badge: HTMLElement): void {
  const ghost = badge.cloneNode(true) as HTMLElement;
  ghost.removeAttribute("data-reaction-badge");
  ghost.removeAttribute("data-reaction-landing");
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.pointerEvents = "none";
  badge.after(ghost);
  const animation = ghost.animate([{}, { opacity: 0, transform: "scale(0.4)" }], { duration: 160, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" });
  animation.onfinish = animation.oncancel = () => ghost.remove();
}
