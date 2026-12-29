import { claimTouch, clamp } from "../gestures/index.tsx";
import { SWEEP } from "./scale.ts";

/** Near the middle a small move would be a wild turn, so a finger never counts as closer than this share of the radius. */
const NEAREST = 0.44;
/** A finger cannot turn the dial further past an end than this, in degrees. */
const FURTHEST = 70;
/** The fastest flick, in degrees per second. */
const FASTEST = 1300;
/** A tap further out than this share of the radius means the scale. */
const SCALE_FROM = 0.62;
/** A press that moved less than this and was shorter than this is a tap: pixels and milliseconds. */
const TAP = { way: 6, time: 300 };
/** So many places of the finger are kept to know its speed. */
const TRAIL = 12;

/** A finger on the dial, in pixels from the middle. */
interface Press {
  /** The pointer that turns the dial. All others are ignored. */
  id: number;
  /** Where the middle of the dial is on the screen, from the left. */
  middleX: number;
  /** Where the middle of the dial is on the screen, from the top. */
  middleY: number;
  /** Half the width of the dial. */
  radius: number;
  /** Where the finger is, to the right of the middle. */
  x: number;
  /** Where the finger is, below the middle. */
  y: number;
  /** How far it has moved in all. */
  way: number;
  /** When it came down, to tell a tap from a hold. */
  time: number;
  /** Whether it stopped a dial that still turned. */
  isCaught: boolean;
  /** The step the dial was on, for a finger that is taken away. */
  start: number;
  /** The last angles of the dial and when it had them. */
  trail: [angle: number, time: number][];
}

/** What a finger can do with the dial. */
interface DialMotion {
  /** Where the dial stands now, in degrees from the first mark. */
  angle(): number;
  /** The step the dial is on right now. */
  index(): number;
  /** Whether it still turns after a finger has let go. */
  isGliding(): boolean;
  /** Keeps fingers from turning the dial. */
  isDisabled(): boolean;
  /** A finger has it: the dial stands still where it is. */
  hold(): void;
  /** The finger is gone. What it left behind follows. */
  letGo(): void;
  /** Turns the dial with the finger. */
  turn(angle: number): void;
  /** Goes to the step that is nearest to an angle. */
  glideTo(angle: number): void;
  /** Runs on after a flick, by friction. `speed` in degrees per second. */
  flick(speed: number): void;
  /** Comes to rest on the step it passes right now. */
  stop(): void;
  /** Goes back to the step where the finger took it. */
  goBack(index: number): void;
  /** Called after a mouse, so that keys work too. */
  focus(): void;
}

/** Degrees that a move to `x`, `y` turns the dial, less than the finger near the middle. */
const turnOf = (press: Press, x: number, y: number): number => {
  const distance = Math.hypot((press.x + x) / 2, (press.y + y) / 2);
  const near = Math.min(1, distance / (NEAREST * press.radius));
  const turn = Math.atan2(press.x * y - press.y * x, press.x * x + press.y * y);
  return turn * near * near * (180 / Math.PI);
};

/** Degrees per second at the end of a turn. A finger that rested first has none. */
const speedOf = (trail: Press["trail"], releasedAt: number): number => {
  const [angle, time] = trail[trail.length - 1]!;
  const [angleBefore, timeBefore] = trail.find(([, at]) => time - at < 80) ?? [angle, time];
  if (releasedAt - time > 60 || time <= timeBefore) return 0;
  return clamp(((angle - angleBefore) / (time - timeBefore)) * 1000, -FASTEST, FASTEST);
};

/** The finger on the ring: it turns the dial around the middle, taps a mark or flicks the dial on. */
export function createFinger(wheel: HTMLElement, dial: DialMotion) {
  const view = wheel.ownerDocument.defaultView!;
  let press: Press | undefined;
  /** The last press that was looked at: ui hands on one that the listener also hears. */
  let seen: PointerEvent | undefined;

  /** Hears where the finger goes, but only while it is down. */
  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", onMove as EventListener);
    view[change]("pointerup", onUp as EventListener);
    view[change]("pointercancel", onUp as EventListener);
  };

  /** Whether a press is one that may turn or stop the dial. */
  const isForUs = (event: PointerEvent): boolean =>
    event.button === 0 && event.isPrimary && !dial.isDisabled() && wheel.contains(event.target as Node);

  /** Takes the dial, or stops one that glides under a finger in the middle. */
  function onDown(event: PointerEvent): void {
    if (event === seen) return;
    seen = event;
    if (!isForUs(event)) return;
    // The end of an earlier press never came.
    cancel();
    if ((event.target as Element).closest?.("[data-dial-middle]")) {
      if (dial.isGliding()) dial.stop();
      return;
    }
    take(event);
  }

  /** Begins to turn the dial with this finger. */
  function take(event: PointerEvent): void {
    const box = wheel.getBoundingClientRect();
    const [middleX, middleY] = [box.left + box.width / 2, box.top + box.height / 2];
    const taken: Press = {
      id: event.pointerId,
      middleX,
      middleY,
      radius: box.width / 2,
      x: event.clientX - middleX,
      y: event.clientY - middleY,
      way: 0,
      time: event.timeStamp,
      isCaught: dial.isGliding(),
      start: 0,
      trail: [],
    };
    press = taken;
    dial.hold();
    // Only now: a dial that was caught may have passed one more step.
    taken.start = dial.index();
    taken.trail.push([dial.angle(), event.timeStamp]);
    listen(true);
    try {
      wheel.setPointerCapture(event.pointerId);
    } catch {
      // The pointer is gone already: a replayed first press.
    }
  }

  /** Turns the dial by the way of the finger around the middle. */
  function onMove(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    if (event.pointerType === "mouse" && event.buttons === 0) return cancel();
    let angle = dial.angle();
    const all = event.getCoalescedEvents?.() ?? [];
    for (const point of all.length ? all : [event]) {
      const x = point.clientX - press.middleX;
      const y = point.clientY - press.middleY;
      angle += turnOf(press, x, y);
      press.way += Math.hypot(x - press.x, y - press.y);
      press.x = x;
      press.y = y;
    }
    angle = clamp(angle, -FURTHEST, SWEEP + FURTHEST);
    press.trail.push([angle, event.timeStamp]);
    if (press.trail.length > TRAIL) press.trail.shift();
    dial.turn(angle);
  }

  /** Lets the dial go: a tap turns it there, a flick lets it run on. */
  function onUp(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    if (event.type === "pointercancel") return cancel();
    const ended = press;
    letGo();
    if (event.pointerType === "mouse") dial.focus();
    const isTap = ended.way < TAP.way && event.timeStamp - ended.time < TAP.time;
    if (isTap) dial.glideTo(tappedAngle(ended));
    else dial.flick(speedOf(ended.trail, event.timeStamp));
  }

  /** The angle a tap means: its place on the scale, or where the dial stands. */
  function tappedAngle({ x, y, radius, isCaught }: Press): number {
    const isOnScale = Math.hypot(x, y) > radius * SCALE_FROM;
    if (!isOnScale || isCaught) return dial.angle();
    return (Math.atan2(x, -y) * 180) / Math.PI + SWEEP / 2;
  }

  /** Lets go of the finger, if there is one. Something else moves the dial from here on. */
  function letGo(): void {
    if (!press) return;
    press = undefined;
    listen(false);
    dial.letGo();
  }

  /** The finger was taken away: the dial goes back to where it was. */
  function cancel(): void {
    if (!press) return;
    const { start } = press;
    letGo();
    dial.goBack(start);
  }

  const release = claimTouch(wheel, () => press !== undefined);
  wheel.addEventListener("pointerdown", onDown);

  return {
    /** Takes a press that began before the dial was attached. */
    press: onDown,
    cancel,
    letGo,
    /** Lets go of the finger and stops listening. */
    destroy(): void {
      letGo();
      release();
      wheel.removeEventListener("pointerdown", onDown);
    },
  };
}
