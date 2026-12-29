/** So many degrees of tilt from the first reading move the light to the edge of the card. */
const EDGE_ANGLE = 25;
/** How much of the way to the reading the card goes in one frame. */
const EASING = 0.2;
/** Without a reading for this long, in ms, the device has no sensor that we can use. */
const PATIENCE = 1000;

/** How a device is held, in degrees, as `deviceorientation` reports it. */
interface Reading {
  /** The tilt to the front and to the back, -180 to 180. */
  beta: number;
  /** The tilt to the left and to the right, -90 to 90. */
  gamma: number;
}

/** Shows a point of the light on a card: `x` and `y` in percent, `opacity` 0 or 1. */
type Writer = (element: HTMLElement, x: number, y: number, opacity: number) => void;

/** A card that follows the device, as the root gets it back. */
export interface HoloTracker {
  /** Whether the device moves the card now. The finger then has to leave it alone. */
  active: () => boolean;
  /** Ends the tracking of this card, when it leaves the page. */
  dispose: () => void;
}

/** What we know about one card that follows the device. */
interface Card {
  /** The root of the card, which gets the attributes and variables. */
  element: HTMLElement;
  /** Shows a point of the light on the card. */
  write: Writer;
  /** Whether the app lets the card move at the moment. */
  enabled: () => boolean;
  /** Whether a part of the card is on the screen. */
  visible: boolean;
  /** Whether readings count for this card now. */
  running: boolean;
  /** The first reading, which is the position of rest. */
  baseline?: Reading;
  /** The rotation of the screen at that reading. */
  angle: number;
  /** Where the light is now, from left to right in percent. */
  x: number;
  /** Where the light is now, from top to bottom in percent. */
  y: number;
  /** Where the last reading wants the light, from left to right. */
  targetX: number;
  /** Where the last reading wants the light, from top to bottom. */
  targetY: number;
  /** The value of `x` that was written last, `NaN` before the first. */
  lastX: number;
  /** The value of `y` that was written last, `NaN` before the first. */
  lastY: number;
  /** Gives up on a device that sends no reading. */
  timer?: ReturnType<typeof setTimeout>;
}

const cards = new Set<Card>();
let observer: IntersectionObserver | undefined;
let motion: MediaQueryList;
let listening = false;
let frame = 0;

/** Lets a card follow the device. All cards share one listener and one observer, which go with the last card. */
export function trackHoloOrientation(
  element: HTMLElement,
  write: Writer,
  enabled: () => boolean,
): HoloTracker {
  const card: Card = {
    element,
    write,
    enabled,
    visible: false,
    running: false,
    angle: 0,
    x: 50,
    y: 50,
    targetX: 50,
    targetY: 50,
    lastX: NaN,
    lastY: NaN,
  };
  if (!cards.size) startWatching();
  cards.add(card);
  observer!.observe(element);
  const tracker: HoloTracker = {
    active: () => card.running && !!card.baseline,
    dispose: () => {
      if (cards.has(card)) remove(card);
    },
  };
  return tracker;
}

/** The point of the light in percent for a reading: how far the device has turned since the first one. */
export function holoOrientationPoint(reading: Reading, baseline: Reading, angle: number): [number, number] {
  const x = reading.gamma - baseline.gamma;
  // `beta` jumps from 180 to -180 when an upright device passes that point.
  const y = ((reading.beta - baseline.beta + 540) % 360) - 180;
  const [dx, dy] = turnToScreen(x, y, ((angle % 360) + 360) % 360);
  return [percentOf(dx), percentOf(dy)];
}

/** Turns the axes of the device to those of a screen that is rotated by `rotation` degrees. */
function turnToScreen(x: number, y: number, rotation: number): [number, number] {
  if (rotation === 90) return [y, -x];
  if (rotation === 270) return [-y, x];
  if (rotation === 180) return [-x, -y];
  return [x, y];
}

/** The place on the card for a turn in degrees, 50 in the middle and never over the edge. */
const percentOf = (degrees: number): number => 50 + Math.max(-1, Math.min(1, degrees / EDGE_ANGLE)) * 50;

/** Starts what all cards share: watching the viewport, the tab and the setting for reduced motion. */
function startWatching(): void {
  motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      for (const card of cards) if (card.element === entry.target) card.visible = entry.isIntersecting;
    }
    sync();
  });
}

/** Ends what all cards share, after the last card has gone. */
function stopWatching(): void {
  observer?.disconnect();
  observer = undefined;
  document.removeEventListener("visibilitychange", sync);
  motion.removeEventListener("change", sync);
}

/** Takes a card out for good and lays it flat. */
function remove(card: Card): void {
  pause(card);
  observer?.unobserve(card.element);
  cards.delete(card);
  sync();
  if (!cards.size) stopWatching();
}

/** Lays a card flat. When it goes on, its next reading is the new position of rest. */
function pause(card: Card): void {
  clearTimeout(card.timer);
  card.timer = undefined;
  card.running = false;
  if (!card.baseline) return;
  card.element.removeAttribute("data-active");
  card.write(card.element, 50, 50, 0);
  card.baseline = undefined;
}

/** Decides which cards may move now, and listens to the sensor only while there is one. */
function sync(): void {
  let isNeeded = false;
  for (const card of cards) {
    const canRun = card.visible && !document.hidden && !motion.matches && card.enabled();
    if (canRun && !card.running) {
      card.running = true;
      card.timer = setTimeout(() => remove(card), PATIENCE);
    } else if (!canRun && card.running) pause(card);
    isNeeded ||= canRun;
  }
  listenToSensor(isNeeded);
  if (!isNeeded && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

/** Adds or removes the one listener for the sensor, if that changes anything. */
function listenToSensor(isNeeded: boolean): void {
  if (isNeeded === listening) return;
  listening = isNeeded;
  if (isNeeded) window.addEventListener("deviceorientation", orient);
  else window.removeEventListener("deviceorientation", orient);
}

/** Takes a reading of the sensor as the new target of every card that moves. */
function orient(event: DeviceOrientationEvent): void {
  const { beta, gamma } = event;
  // A device without the sensor sends one event with `null`.
  if (beta == null || gamma == null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
  sync();
  const reading = { beta, gamma };
  const angle = window.screen.orientation?.angle ?? 0;
  for (const card of cards) {
    if (!card.running) continue;
    if (!card.baseline || card.angle !== angle) startFrom(card, reading, angle);
    [card.targetX, card.targetY] = holoOrientationPoint(reading, card.baseline!, angle);
  }
  if (listening && !frame) frame = requestAnimationFrame(paint);
}

/** Makes a reading the position of rest, at the first one and after the screen was rotated. */
function startFrom(card: Card, reading: Reading, angle: number): void {
  card.baseline = reading;
  card.angle = angle;
  card.x = card.y = 50;
  card.lastX = card.lastY = NaN;
  clearTimeout(card.timer);
  card.timer = undefined;
}

/** One frame: every card goes a part of its way. No next frame once all of them have arrived. */
function paint(): void {
  frame = 0;
  let isMoving = false;
  for (const card of cards) {
    if (!card.running || !card.baseline) continue;
    card.x = nearer(card.x, card.targetX);
    card.y = nearer(card.y, card.targetY);
    writeIfChanged(card);
    isMoving ||= card.x !== card.targetX || card.y !== card.targetY;
  }
  if (isMoving) frame = requestAnimationFrame(paint);
}

/** The next value on the way to `target`, and `target` itself for the last small step. */
function nearer(value: number, target: number): number {
  const next = value + (target - value) * EASING;
  return Math.abs(target - next) < 0.05 ? target : next;
}

/** Writes steps of 0.1 percent and nothing finer, or the noise of the sensor would show. */
function writeIfChanged(card: Card): void {
  const x = Math.round(card.x * 10) / 10;
  const y = Math.round(card.y * 10) / 10;
  if (x === card.lastX && y === card.lastY) return;
  card.lastX = x;
  card.lastY = y;
  card.element.setAttribute("data-active", "true");
  card.write(card.element, x, y, 1);
}
