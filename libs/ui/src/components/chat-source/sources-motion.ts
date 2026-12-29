import { animateAfter, directionOf, pairValue, reducesMotion } from "@rivetjs/cdk/gestures";
import type { PairValue } from "@rivetjs/cdk/gestures";

const SPRING = { stiffness: 484, damping: 40 };
/** Milliseconds between the starts of two icons. */
const STAGGER = 18;
const PILL = { wait: 110, next: 26, duration: 150 };
const TITLE = { wait: 120, next: 26, duration: 170, step: 8 };
const EASE = "cubic-bezier(0.2, 0, 0, 1)";

/** Two numbers for sideways and down: a place on the page or a speed. */
type Pair = readonly [number, number];
const STILL: Pair = [0, 0];

/** One part on its way to its own place. */
interface Flight {
  /** How far it still is from its place, sideways and down. */
  value: PairValue;
  /** Runs while the part waits for its turn. */
  timer?: ReturnType<typeof setTimeout>;
}

/** Where a flight comes from and when it begins. */
interface FlightStart {
  /** The place on the page it starts at. */
  from: Pair;
  /** The speed it already has, in pixels per second. */
  velocity: Pair;
  /** Milliseconds until it is let go. */
  wait: number;
  /** Called when the part has come to rest. */
  onRest?: () => void;
}

/**
 * Moves the icons of a list of sources between its line and its pills whenever the list opens or folds. Every icon stands in the
 * page twice, and the one that is seen starts where the other one was. Gives back what ends it.
 */
export function attachSourcesMotion(root: HTMLElement, isEnabled: () => boolean): () => void {
  const parts = findParts(root);
  let flights: Flight[] = [];
  let arrow: Flight | undefined;
  let animations: Animation[] = [];
  let wasOpen = root.hasAttribute("data-expanded");

  /** Puts everything that moves into its place at once. */
  const halt = (): void => {
    flights.forEach(land);
    land(arrow);
    flights = [];
    arrow = undefined;
    for (const animation of animations.splice(0)) animation.cancel();
    root.removeAttribute("data-flying");
  };

  /** Says that no icon flies any more, once the last one rests. */
  const onRest = (): void => {
    if (flights.every(({ value }) => !value.isMoving)) root.removeAttribute("data-flying");
  };

  /** Sends each icon from the place its twin had. The way home begins with the last one. */
  const flyIcons = (isOpen: boolean, places: (Pair | null | undefined)[], speeds: Pair[]): void => {
    const icons = isOpen ? parts.pillIcons() : parts.stackIcons();
    const last = Math.min(places.length, icons.length) - 1;
    root.setAttribute("data-flying", isOpen ? "out" : "home");
    icons.forEach((icon, i) => {
      const from = places[i];
      if (!icon || !from) return;
      const wait = (isOpen ? i : last - i) * STAGGER;
      flights[i] = fly(icon, { from, velocity: speeds[i] ?? STILL, wait, onRest });
    });
    if (!flights.length) root.removeAttribute("data-flying");
  };

  /** Lets the pills and their titles come after the icons. */
  const showPills = (): void => {
    const step = `${-TITLE.step * directionOf(root)}px 0`;
    parts.pills().forEach((pill, i) => {
      animations.push(fadeIn(pill, i));
      const flying = flights[i] ? iconOf(pill) : undefined;
      for (const part of pill.children) if (part !== flying) animations.push(slideIn(part, i, step));
    });
  };

  /** Starts the motion. Turned round halfway, every icon goes on from its place with its speed. */
  const turn = (isOpen: boolean): void => {
    const chevron = parts.arrow();
    const { iconPlaces, arrowPlace } = placesBefore(root, isOpen, chevron);
    const speeds = flights.map(({ value }) => value.velocity());
    const arrowSpeed = arrow?.value.velocity() ?? STILL;
    halt();
    if (chevron && arrowPlace) arrow = fly(chevron, { from: arrowPlace, velocity: arrowSpeed, wait: 0 });
    flyIcons(isOpen, iconPlaces, speeds);
    if (isOpen) showPills();
  };

  /** Looks whether the list was opened or folded. */
  const onChange = (): void => {
    const isOpen = root.hasAttribute("data-expanded");
    if (isOpen === wasOpen) return;
    wasOpen = isOpen;
    if (!isEnabled() || reducesMotion()) return halt();
    turn(isOpen);
  };

  const observer = new MutationObserver(onChange);
  observer.observe(root, { attributes: true, attributeFilter: ["data-expanded"] });
  return () => {
    observer.disconnect();
    halt();
  };
}

/** Finds the parts of the list each time they are asked for: an answer that grows brings new ones. */
const findParts = (root: HTMLElement) => {
  /** All elements for a selector, in the order of the page. */
  const all = (selector: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(selector)];
  /** The pills in the open list, in their order. */
  const pills = (): HTMLElement[] =>
    all("[data-slot=chat-sources-list] [data-slot=chat-source-trigger-link]");
  return {
    pills,
    /** The icon of each pill, or nothing for a pill without one. */
    pillIcons: () => pills().map(iconOf),
    /** The icons stacked in the line. */
    stackIcons: () => all("[data-slot=chat-sources-favicons] > *"),
    /** The arrow at the end of the line. */
    arrow: () =>
      root.querySelector<HTMLElement>("[data-slot=chat-sources-trigger] [data-slot=disclosure-indicator]"),
  };
};

/** The icon in a pill, if it has one. */
const iconOf = (pill: HTMLElement): HTMLElement | null =>
  pill.querySelector<HTMLElement>("[data-slot=chat-source-icon]");

/** Measures where icons and arrow stood before the list changed: the line is drawn as it was for that moment. */
const placesBefore = (root: HTMLElement, isOpen: boolean, chevron: HTMLElement | null) => {
  const parts = findParts(root);
  const icons = isOpen ? parts.stackIcons() : parts.pillIcons();
  root.setAttribute("data-measure", isOpen ? "stack" : "line");
  const iconPlaces = icons.map((icon) => icon && middleOf(icon));
  const arrowPlace = chevron && middleOf(chevron);
  root.removeAttribute("data-measure");
  return { iconPlaces, arrowPlace };
};

/** The middle of an element on the page. */
const middleOf = (element: Element): Pair => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
};

/** Puts a part where it starts and lets it go to its own place, at once or after a while. */
const fly = (element: HTMLElement, { from, velocity, wait, onRest }: FlightStart): Flight => {
  const [x, y] = middleOf(element);
  const value = pairValue([0, 0], {
    // `translate`, not `transform`: the arrow turns while it goes, and its way must not turn with it.
    pose: (dx, dy) => [[element, { translate: dx || dy ? `${dx.toFixed(2)}px ${dy.toFixed(2)}px` : "" }]],
    precision: () => 1,
  });
  value.set(from[0] - x, from[1] - y);
  /** Lets the spring pull the part to its place. */
  const start = (): void => value.to([0, 0], { ...SPRING, velocity, onRest });
  if (wait) return { value, timer: setTimeout(start, wait) };
  start();
  return { value };
};

/** Ends a flight with the part in its place. */
const land = (flight: Flight | undefined): void => {
  if (!flight) return;
  clearTimeout(flight.timer);
  flight.value.set(0, 0);
};

/** Fades the ground of a pill in, each one a little later. */
const fadeIn = (pill: HTMLElement, i: number): Animation => {
  const wait = PILL.wait + i * PILL.next;
  const duration = wait + PILL.duration;
  const frames = [{ opacity: 0 }, { opacity: 0, offset: wait / duration, easing: EASE }, { opacity: 1 }];
  return pill.animate(frames, { pseudoElement: "::before", duration });
};

/** Lets what stands beside the icon come after it with a short step. */
const slideIn = (part: Element, i: number, step: string): Animation =>
  animateAfter(
    part,
    TITLE.wait + i * TITLE.next,
    [
      { opacity: 0, translate: step },
      { opacity: 1, translate: "0 0" },
    ],
    { duration: TITLE.duration, easing: EASE, fill: "backwards" },
  );
