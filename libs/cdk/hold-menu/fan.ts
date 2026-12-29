import { isUsable, nameOf } from "./actions.ts";
import { attachHoldLayer } from "./attach.ts";
import { fanSpots, wordPlace } from "./fan-spots.ts";
import { settled } from "./motion.ts";
import type { HoldController, HoldLook, HoldMenuOptions, HoldPoint } from "./types.ts";

/** An action catches a finger that is this near, in pixels. */
const REACH = 46;
/** The share of the way an action comes to meet the finger. */
const LEAN = 0.25;
/** Milliseconds from the start of one action to the start of the next. */
const STAGGER = 22;
/** By now the last action is on its way, and none has to wait for the finger. */
const ALL_STARTED = 140;

/** Three to five actions that open in an arc around a finger that rests, towards the middle of the screen. */
export const attachHoldFan = (trigger: HTMLElement, options: HoldMenuOptions = {}): HoldController =>
  attachHoldLayer(trigger, options, fanLook(trigger));

/** Moves the fan: out of the finger, towards it when it comes near, and back into it. */
function fanLook(trigger: HTMLElement): HoldLook {
  let centre: HoldPoint = { x: 0, y: 0 };
  let spots: HoldPoint[] = [];
  let word: HTMLElement | null = null;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let held: HTMLElement | undefined;

  /** Ends the waiting ring and every timer that is still to come. */
  const reset = (): void => {
    clearTimeout(waiting);
    held?.removeAttribute("data-waiting");
  };
  /** Puts all actions under the finger, without a way there. */
  const gather = (items: HTMLElement[]): void => {
    for (const item of items) {
      item.style.transition = "none";
      item.removeAttribute("data-picked");
      put(item, centre);
    }
  };
  /** Sends the actions to their places, one a little after the other. */
  const spread = (items: HTMLElement[]): void => {
    for (const [i, item] of items.entries()) {
      item.style.removeProperty("transition");
      item.style.transitionDelay = `${i * STAGGER}ms`;
      put(item, spots[i]!);
    }
    waiting = setTimeout(
      () => items.forEach((item) => item.style.removeProperty("transition-delay")),
      ALL_STARTED,
    );
  };
  /** The number of the action a finger at `point` reaches, `-1` for none. */
  const nearestTo = (point: HoldPoint, items: HTMLElement[]): number => {
    let near = -1;
    let least = REACH;
    for (const [i, spot] of spots.entries()) {
      const distance = Math.hypot(point.x - spot.x, point.y - spot.y);
      if (distance >= least || !isUsable(items[i]!)) continue;
      least = distance;
      near = i;
    }
    return near;
  };

  const look: HoldLook = {
    delay: 320,
    onPress(point, layer) {
      if (!layer) return;
      held = layer;
      put(layer.querySelector("[data-hold-dot]"), point);
      waiting = setTimeout(() => layer.setAttribute("data-waiting", ""));
    },
    onRelease: reset,
    show({ layer, items }, point) {
      reset();
      const page = trigger.ownerDocument;
      const width = page.documentElement.clientWidth;
      centre = point;
      spots = fanSpots(point, items.length, width, page.defaultView!.innerHeight);
      word = layer.querySelector<HTMLElement>("[data-hold-word]");
      put(layer.querySelector("[data-hold-dot]"), point);
      if (word) {
        // The name is centred over the arc by its own width, which changes from action to action.
        const { x, y } = wordPlace(spots, point, width);
        word.style.top = `${y}px`;
        word.style.left = `${x}px`;
      }
      gather(items);
      // The first place has to be seen, or there is no way from there.
      void layer.offsetWidth;
      spread(items);
    },
    move({ items, mark }, point) {
      const near = nearestTo(point, items);
      mark(items[near]);
      for (const [i, item] of items.entries()) put(item, i === near ? leanTo(spots[i]!, point) : spots[i]!);
    },
    onMark(item) {
      // The last name stays while it fades.
      if (word && item) word.textContent = nameOf(item);
    },
    letGo: (_, hasMoved) => hasMoved,
    hide({ layer, items }, picked, done) {
      reset();
      picked?.setAttribute("data-picked", "");
      for (const item of items) {
        item.style.removeProperty("transition-delay");
        if (item !== picked) put(item, centre);
      }
      void settled(layer).then(done);
    },
    reset,
  };
  return look;
}

/** Moves an element with its middle to a point. Our css does the way there. */
const put = (element: HTMLElement | null, { x, y }: HoldPoint): void => {
  if (element) element.style.translate = `${x}px ${y}px`;
};

/** A place a little nearer to the finger than `spot`. */
const leanTo = (spot: HoldPoint, point: HoldPoint): HoldPoint => ({
  x: spot.x + (point.x - spot.x) * LEAN,
  y: spot.y + (point.y - spot.y) * LEAN,
});
