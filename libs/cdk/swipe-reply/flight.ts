import { cloneWithoutIds, samplesDuration, springCurve } from "../gestures/index.tsx";
import { arcFrames, giveFrames, hopFrames, LANDING, planFlight, UP } from "./flight-frames.ts";
import type { FlightPath } from "./flight-frames.ts";
import { throwSparks } from "./sparks.ts";

/** What `flyReaction` needs to bring an icon from the bar to the message. */
export interface ReactionFlight {
  /** The reaction on the message, as the app has drawn it. */
  badge: HTMLElement;
  /** What gives when the icon lands. */
  message: HTMLElement;
  /** Where the icon was in the bar. */
  from: DOMRect;
  /** Whether the badge was there before. A copy of its icon stands in its place until the new one lands. */
  isThere?: boolean;
  /** Gives a tick in the hand when the icon lands. */
  tick: (ms: number) => void;
  /** Called when everything is at rest again. */
  onRest: () => void;
}

/** When the second, softer tick comes after the landing, in milliseconds. */
const SECOND_TICK = 330;
const FADE_AWAY = { duration: 160, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" } as const;

/** The picked icon jumps off the bar in an arc, lands on the message with two hops, and the message gives a little. */
export function flyReaction({ badge, message, from, isThere, tick, onRest }: ReactionFlight): void {
  const icon = badge.querySelector<SVGElement | HTMLElement>("[data-reaction-icon]") ?? badge;
  // It may just be popping in.
  cancelAnimations(icon);
  const path = planFlight(from, icon.getBoundingClientRect());
  badge.setAttribute("data-reaction-landing", "");
  const standing = isThere && icon !== badge && icon instanceof HTMLElement ? leaveCopy(icon) : undefined;

  flyIcon(icon, path);
  const spot = badge.querySelector<HTMLElement>("[data-reaction-spot]");
  if (spot) growSpot(spot, path);
  const give = message.animate(giveFrames(), { delay: path.duration, duration: LANDING });
  const sparks = throwSparks(badge, path.duration);

  /** Makes the landing felt, and takes the copy away under the icon. */
  const land = (): void => {
    standing?.remove();
    tick(14);
  };
  const timers = [setTimeout(land, path.duration), setTimeout(() => tick(5), path.duration + SECOND_TICK)];
  void give.finished
    .catch(() => timers.forEach(clearTimeout))
    .then(() => {
      standing?.remove();
      for (const spark of sparks) spark.remove();
      cancelAnimations(icon);
      badge.removeAttribute("data-reaction-landing");
      onRest();
    });
}

/** Ends everything that moves an element, and gives it back to CSS. */
function cancelAnimations(element: Element): void {
  for (const animation of element.getAnimations()) animation.cancel();
}

/** Leaves a copy of the icon where it stands, while the real one flies in. */
function leaveCopy(icon: HTMLElement): HTMLElement {
  const copy = cloneWithoutIds(icon);
  copy.removeAttribute("data-reaction-icon");
  Object.assign(copy.style, {
    position: "absolute",
    left: `${icon.offsetLeft}px`,
    top: `${icon.offsetTop}px`,
    margin: "0",
  });
  icon.after(copy);
  return copy;
}

/** Plays the arc, the change of size on the way, and the hops after it. */
function flyIcon(icon: Element, path: FlightPath): void {
  icon.animate(arcFrames(path), { duration: path.duration });
  const curve = springCurve();
  icon.animate(
    curve.map((share) => ({ scale: `${path.size + (1.2 - path.size) * share}` })),
    { duration: Math.min(path.duration, samplesDuration(curve)), fill: "forwards" },
  );
  icon.animate(hopFrames(path.side, 1), { delay: path.duration, duration: LANDING });
}

/** Lets the disc under the icon grow right before the landing, and hop with it. */
function growSpot(spot: HTMLElement, path: FlightPath): void {
  spot.animate(
    [
      { opacity: 0, scale: "0.3" },
      { opacity: 1, scale: "1.12" },
    ],
    { delay: path.duration - 90, duration: 90, easing: UP, fill: "backwards" },
  );
  spot.animate(hopFrames(path.side, 0.6), { delay: path.duration, duration: LANDING });
}

/** Fades out a copy of the reaction that goes, while the app takes the real one away. */
export function sendOff(badge: HTMLElement): void {
  const copy = cloneWithoutIds(badge);
  copy.removeAttribute("data-reaction-badge");
  copy.removeAttribute("data-reaction-landing");
  copy.setAttribute("aria-hidden", "true");
  copy.style.pointerEvents = "none";
  badge.after(copy);
  const animation = copy.animate([{}, { opacity: 0, transform: "scale(0.4)" }], FADE_AWAY);
  animation.onfinish = animation.oncancel = () => copy.remove();
}
