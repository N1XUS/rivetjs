// Three to five actions open in an arc around the finger, towards the middle of the screen, and lean towards the finger when it
// comes near. Extra parts in the layer: [data-hold-dot] under the finger, [data-hold-word] with the name of the marked action.
import { attachHoldLayer, nameOf, settled, type HoldController, type HoldLook, type HoldMenuOptions, type HoldPoint } from "./layer.ts";

/** From the finger to the middle of an action. The larger ones are for corners, where only a quarter of a circle is left. */
const RADII = [96, 120, 148, 180];
/** Between the middles of two actions, along the arc. */
const APART = 63;
/** Half an action, and what it keeps from the edge. */
const HALF = 26;
const EDGE = HALF + 8;
/** An action catches a finger this near. */
const REACH = 46;
/** How far it comes to meet the finger. */
const LEAN = 0.25;
const STAGGER = 22;

/** Middles of `count` actions around `point`: towards the middle of the screen, up if there is room, never over an edge. */
export function fanSpots(point: HoldPoint, count: number, width: number, height: number): HoldPoint[] {
  if (!count) return [];
  const wanted = Math.atan2(height * 0.32 - point.y, width / 2 - point.x);
  let best: HoldPoint[] = [];
  let least = Infinity;
  for (const radius of RADII) {
    for (let away = 0; away <= Math.PI && least > 0; away += 0.06) {
      for (const angle of [wanted + away, wanted - away]) {
        const spots = Array.from({ length: count }, (_, i) => {
          const turn = angle + ((i - (count - 1) / 2) * APART) / radius;
          return { x: point.x + Math.cos(turn) * radius, y: point.y + Math.sin(turn) * radius };
        });
        const over = spots.reduce((sum, { x, y }) => sum + Math.max(0, EDGE - x, x - width + EDGE) + Math.max(0, EDGE - y, y - height + EDGE), 0);
        if (over < least - 0.01) {
          least = over;
          best = spots;
        }
      }
    }
  }
  // The last few pixels, for a finger right in the corner.
  const inward = (values: number[], size: number): number => Math.max(0, EDGE - Math.min(...values)) - Math.max(0, Math.max(...values) - size + EDGE);
  const dx =
    least &&
    inward(
      best.map((spot) => spot.x),
      width,
    );
  const dy =
    least &&
    inward(
      best.map((spot) => spot.y),
      height,
    );
  best = best.map(({ x, y }) => ({ x: x + dx, y: y + dy }));
  // Read from left to right, whichever way the arc turned.
  return best[0]!.x > best[count - 1]!.x ? best.reverse() : best;
}

function fanLook(trigger: HTMLElement): HoldLook {
  let centre: HoldPoint = { x: 0, y: 0 };
  let spots: HoldPoint[] = [];
  let word: HTMLElement | null = null;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let held: HTMLElement | undefined;

  const put = (element: HTMLElement | null, { x, y }: HoldPoint): void => {
    if (element) element.style.translate = `${x}px ${y}px`;
  };
  const reset = (): void => {
    clearTimeout(waiting);
    held?.removeAttribute("data-waiting");
  };

  return {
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
      const height = page.defaultView!.innerHeight;
      centre = point;
      spots = fanSpots(point, items.length, width, height);
      word = layer.querySelector<HTMLElement>("[data-hold-word]");
      put(layer.querySelector("[data-hold-dot]"), point);
      if (word) {
        const ys = spots.map((spot) => spot.y);
        const above = Math.min(...ys) - HALF - 24 - 36;
        word.style.top = `${above >= 16 ? above : Math.max(...ys, point.y) + HALF + 24}px`;
        // The name is centred over the arc by its own width, which changes from action to action.
        const middle = (Math.min(...spots.map((spot) => spot.x)) + Math.max(...spots.map((spot) => spot.x))) / 2;
        word.style.left = `${Math.min(Math.max(middle, 96), width - 96)}px`;
      }
      for (const [i, item] of items.entries()) {
        item.style.transition = "none";
        item.removeAttribute("data-picked");
        put(item, centre);
      }
      void layer.offsetWidth;
      for (const [i, item] of items.entries()) {
        item.style.removeProperty("transition");
        item.style.transitionDelay = `${i * STAGGER}ms`;
        put(item, spots[i]!);
      }
      waiting = setTimeout(() => items.forEach((item) => item.style.removeProperty("transition-delay")), 140);
    },
    move({ items, mark }, point) {
      let near = -1;
      let least = REACH;
      for (const [i, spot] of spots.entries()) {
        const distance = Math.hypot(point.x - spot.x, point.y - spot.y);
        if (distance < least && !items[i]!.matches(":disabled, [aria-disabled=true]")) {
          least = distance;
          near = i;
        }
      }
      mark(items[near]);
      for (const [i, item] of items.entries()) {
        const spot = spots[i]!;
        put(item, i === near ? { x: spot.x + (point.x - spot.x) * LEAN, y: spot.y + (point.y - spot.y) * LEAN } : spot);
      }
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
}

export const attachHoldFan = (trigger: HTMLElement, options: HoldMenuOptions = {}): HoldController => attachHoldLayer(trigger, options, fanLook(trigger));
