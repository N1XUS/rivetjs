// Money in a few glasses.
//
//   [data-money-pots]                  position: relative
//     [data-pot="id"]                  a button. `aria-pressed`: a drop was taken from it
//       [data-pot-tank]                see water.ts
//       [data-pot-amount]              text
//     [data-pots-drop]                 position: absolute; left: 0; top: 0; no size, on show while the root has [data-held]
//       [data-pots-drop-body]          the drop itself, around that point
//         [data-pots-drop-amount]      text
//
// A drop is pulled sideways or after a short rest of the finger (a quick movement up or down is the page's), or a pot is pressed and then
// another one. The amounts are whole numbers; what is in the drop is in no pot, and it always lands somewhere.
import { attachDrag, attachHold, clamp, type Gesture, isSideways, reducesMotion, springValue, targetOf, tick } from "../gestures/index.tsx";
import { startDrawing, stopDrawing, wakeDrawing, type Drawing } from "../effects/loop.ts";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { potLevel } from "./level.ts";
import { createWater, type Water } from "./water.ts";

export interface PotAmount {
  id: string;
  /** What is in it, in the smallest unit. */
  amount: number;
  /** What it should hold, in the smallest unit. Without it the pot is measured against all the money there is. */
  goal?: number;
}

export type MoneyPotsEvent =
  /** A drop left a pot. It is in no pot now. */
  | { type: "lift"; from: string; amount: number }
  /** It fell into another one. */
  | { type: "move"; from: string; to: string; amount: number }
  /** It fell back into its own. */
  | { type: "return"; from: string; amount: number }
  /** The pot is empty. */
  | { type: "refuse"; from: string }
  /** `onMove` did not work out: the drop goes back. */
  | { type: "fail"; from: string; to: string; amount: number };

export interface MoneyPotsOptions {
  /** The pots in their order. When an amount in here changes, it is shown; what a drop did stays on show until then. */
  pots: readonly PotAmount[];
  /** How much one drop takes, in the smallest unit. A pot with less gives what it has. */
  drop: number;
  /** How an amount is written. */
  format: (amount: number) => string;
  /** Decimal sign in `format`. @default "." */
  decimal?: string;
  /** The words of a pot for somebody who does not see it. */
  describe: (id: string, amount: number) => string;
  /** Moves the money. When the promise fails the drop flies back. */
  onMove?: (from: string, to: string, amount: number) => unknown;
  onEvent?: (event: MoneyPotsEvent) => void;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
}

export interface MoneyPotsController {
  /** What is in the pots now, by id. A drop in the air is in none of them. */
  readonly amounts: Readonly<Record<string, number>>;
  /** The pot a drop was taken from. */
  readonly held: string | undefined;
  /** Hand over a `pointerdown` that came before the controller, or a `click`. */
  press(event: PointerEvent | MouseEvent): void;
  /** `keydown`: Escape puts the drop back. */
  key(event: KeyboardEvent): void;
  /** Takes a drop out of this pot, or lets the one in the air fall into it. */
  choose(id: string): void;
  /** Other pots, another language. */
  refresh(): void;
  destroy(): void;
}

interface Pot {
  id: string;
  goal: number | undefined;
  /** What the app said last. */
  given: number;
  amount: number;
  /** Moves the app has not answered yet. */
  waiting: number;
  readonly element: HTMLElement;
  readonly tank: HTMLElement;
  readonly text: HTMLElement;
  readonly water: Water;
  readonly gestures: readonly Gesture[];
}

/** Half of the drop. */
const RADIUS = 32;
/** The drop hangs this far above a finger, or nobody would see it. A mouse hides nothing: there it is on the pointer. */
const ABOVE = 26;
/** A finger that rests this long takes a drop. */
const REST = 200;
const GRAVITY = 2600;

export function attachMoneyPots(root: HTMLElement, options: MoneyPotsOptions): MoneyPotsController {
  const drop = root.querySelector<HTMLElement>("[data-pots-drop]")!;
  const body = drop.querySelector<HTMLElement>("[data-pots-drop-body]")!;
  const dropText = body.querySelector<HTMLElement>("[data-pots-drop-amount]")!;
  const pots = new Map<string, Pot>();
  let total = 0;

  const levelOf = (pot: Pot): number => potLevel(pot.amount, pot.goal ?? total);
  const write = (pot: Pot, from: number): void => {
    rollNumber(pot.text, options.format(pot.amount), {
      value: pot.amount,
      previousValue: from,
      decimal: options.decimal ?? ".",
      motion: "step",
      stagger: 26,
    });
    pot.element.setAttribute("aria-label", options.describe(pot.id, pot.amount));
    pot.element.toggleAttribute("data-done", pot.goal !== undefined && pot.amount >= pot.goal);
  };
  const setAmount = (pot: Pot, amount: number): void => {
    const from = pot.amount;
    pot.amount = amount;
    write(pot, from);
    pot.water.to(levelOf(pot), reducesMotion());
    run();
  };

  /* One canvas per pot, one drawing for all: it sleeps when the last surface is still, off screen and in a hidden tab. */
  const run = (): void => wakeDrawing(root);
  const drawing: Drawing = {
    interval: 0,
    draw(delta) {
      let goesOn = false;
      for (const pot of pots.values()) if (pot.water.step(Math.min(0.034, delta))) goesOn = true;
      return goesOn;
    },
    resize() {
      for (const pot of pots.values()) pot.water.measure();
    },
    recheck() {
      for (const pot of pots.values()) pot.water.measure();
    },
  };

  /* The drop */
  let held: { pot: Pot; amount: number } | undefined;
  let x = 0;
  /** Boxes of the tanks, from the corner of the root. Read when a drop is taken, not while it moves. */
  let boxes = new Map<Pot, { left: number; top: number; width: number; height: number }>();
  const height = springValue(0, { pose: (y) => [[drop, { transform: `translate(${x}px, ${y}px)` }]] });
  const bulge = springValue(1, { pose: (size) => [[body, { transform: `scale(${size})` }]], precision: 0.01 });
  let fall: { finish: () => void } | undefined;

  const measure = (): void => {
    const own = root.getBoundingClientRect();
    boxes = new Map(
      [...pots.values()].map((pot) => {
        pot.water.measure();
        const box = pot.tank.getBoundingClientRect();
        return [pot, { left: box.left - own.left, top: box.top - own.top, width: box.width, height: box.height }];
      }),
    );
  };
  const surfaceOf = (pot: Pot): number => boxes.get(pot)!.top + pot.water.surface;
  const tint = (pot: Pot): void => body.style.setProperty("--money-pots-drop-color", getComputedStyle(pot.tank).color);
  const mark = (over?: Pot): void => {
    for (const pot of pots.values()) {
      pot.element.toggleAttribute("data-over", pot === over);
      pot.element.setAttribute("aria-pressed", String(pot === held?.pot));
    }
  };
  const shake = (element: HTMLElement): void => {
    if (!options.isSilent) tick(20);
    if (reducesMotion()) return;
    element.animate({ translate: ["0", "-6px", "5px", "-4px", "2px", "0"] }, { duration: 320, easing: "ease-out" });
  };

  /** Takes a drop. `at`: from the left edge of the tank. `isBack`: nobody took it, a move did not work out. */
  const lift = (pot: Pot, at?: number, wanted = options.drop, isBack = false): boolean => {
    fall?.finish();
    const amount = Math.min(wanted, pot.amount);
    if (amount <= 0) {
      shake(pot.element);
      options.onEvent?.({ type: "refuse", from: pot.id });
      return false;
    }
    measure();
    const box = boxes.get(pot)!;
    const inside = clamp(at ?? box.width / 2, 24, Math.max(24, box.width - 24));
    held = { pot, amount };
    x = box.left + inside;
    height.set(surfaceOf(pot));
    dropText.textContent = options.format(amount);
    // Its colour is there from the start; later it takes over the colour of the pot below it.
    body.style.transition = "none";
    tint(pot);
    void body.offsetWidth;
    body.style.transition = "";
    root.setAttribute("data-held", pot.id);
    bulge.set(0.35);
    bulge.to(1, { velocity: 0, stiffness: 380, damping: 20 });
    if (!reducesMotion()) {
      pot.water.pull(clamp(inside / box.width, 0.2, 0.8), 12);
      pot.water.hit(clamp(inside / box.width, 0.2, 0.8), 140, true);
    }
    setAmount(pot, pot.amount - amount);
    mark();
    if (isBack) return true;
    if (!options.isSilent) tick(8);
    options.onEvent?.({ type: "lift", from: pot.id, amount });
    return true;
  };

  const land = (target: Pot, isBack: boolean): void => {
    const { pot: source, amount } = held!;
    held = undefined;
    root.removeAttribute("data-held");
    mark();
    const box = boxes.get(target)!;
    if (!reducesMotion())
      target.water.hit(
        clamp((x - box.left) / box.width, 0, 1),
        target === source ? 170 : 220 + Math.min(200, (800 * amount) / (target.goal ?? (total || 1))),
        true,
      );
    setAmount(target, target.amount + amount);
    if (!options.isSilent) tick(14);
    if (target === source) return options.onEvent?.({ type: "return", from: source.id, amount });
    if (isBack) return;
    options.onEvent?.({ type: "move", from: source.id, to: target.id, amount });
    const before = [source.given, target.given];
    const answer = options.onMove?.(source.id, target.id, amount);
    if (!(answer instanceof Promise)) return;
    const wait = (by: 1 | -1): void => {
      for (const pot of [source, target]) pot.element.toggleAttribute("data-waiting", (pot.waiting += by) > 0);
    };
    wait(1);
    answer.then(
      () => wait(-1),
      () => {
        wait(-1);
        if (isGone) return;
        options.onEvent?.({ type: "fail", from: source.id, to: target.id, amount });
        // The app has said itself what is in the pots now.
        if (before[0] !== source.given || before[1] !== target.given) return;
        const back = Math.min(amount, target.amount);
        if (held || fall || reducesMotion()) {
          setAmount(target, target.amount - back);
          setAmount(source, source.amount + back);
        } else if (lift(target, undefined, back, true)) {
          const top = Math.min(...[target, source].map((pot) => boxes.get(pot)!.top)) + 20;
          height.to(top, { velocity: 0, stiffness: 300, damping: 26, onRest: () => letFall(source, undefined, true) });
        }
      },
    );
  };

  /**
   * Let go over the water it falls from there, let go under it it floats up. From anywhere else it is carried over the glass first, the
   * longer the way the more time it takes, then it falls: what falls does not fly diagonally.
   */
  function letFall(target: Pot, at?: number, isBack = false): void {
    if (!held) return;
    const box = boxes.get(target)!;
    const from = { x, y: height.get() };
    height.stop();
    const to = { x: clamp(at ?? box.left + box.width / 2, box.left + ABOVE, box.left + box.width - ABOVE), y: surfaceOf(target) + 6 };
    held.pot.water.pull(0, 0);
    root.toggleAttribute("data-falling", true);
    tint(target);
    const finish = (): void => {
      if (!fall) return;
      fall = undefined;
      root.removeAttribute("data-falling");
      for (const animation of flights) animation.cancel();
      x = to.x;
      land(target, isBack);
    };
    let flights: Animation[] = [];
    fall = { finish };
    if (reducesMotion()) return finish();
    const isInside = from.x >= box.left && from.x <= box.left + box.width && from.y <= box.top + box.height;
    const isFloating = isInside && from.y > to.y;
    const top = isFloating ? to.y : isInside ? from.y : Math.min(from.y, box.top + 18);
    const isCarried = !isInside && (Math.abs(to.x - from.x) > 8 || from.y > top);
    const side = isFloating ? 200 : isCarried ? clamp(170 + Math.hypot(to.x - from.x, top - from.y) * 0.7, 190, 380) : 0;
    const down = isFloating ? 0 : Math.sqrt((2 * Math.max(8, to.y - top)) / GRAVITY) * 1000;
    const count = Math.max(2, Math.ceil((side + down) * 0.06));
    const way: Keyframe[] = [];
    const shape: Keyframe[] = [];
    for (let i = 0; i <= count; i++) {
      const ms = (i / count) * (side + down);
      const share = side ? Math.min(1, ms / side) : 1;
      // Carried it starts softly, so one sees where it leaves from.
      const along = isFloating ? 1 - (1 - share) ** 2 : share * share * (3 - 2 * share);
      const falling = down ? clamp((ms - side) / down, 0, 1) : 0;
      const y = falling > 0 ? top + (to.y - top) * falling ** 2 : from.y + (top - from.y) * along;
      // Close to the glass it slides inwards while it falls.
      way.push({ transform: `translate(${from.x + (to.x - from.x) * (side ? along : falling)}px, ${y}px)` });
      shape.push({ transform: `scale(${1 - 0.16 * falling}, ${1 + 0.2 * falling})` });
    }
    bulge.set(1);
    flights = [drop.animate(way, { duration: side + down, fill: "forwards" }), body.animate(shape, { duration: side + down, fill: "forwards" })];
    flights[0]!.onfinish = finish;
  }

  const choose = (pot: Pot): void => {
    if (options.isDisabled) return;
    fall?.finish();
    if (held) return letFall(pot);
    if (!lift(pot)) return;
    // It waits in the middle of the glass, above the water.
    height.to(boxes.get(pot)!.top + ABOVE + 8, { stiffness: 150, damping: 14 });
  };
  const putBack = (): void => {
    if (held && !fall) letFall(held.pot);
  };

  /* A finger */
  const under = (y: number): Pot | undefined => {
    for (const [pot, box] of boxes) if (x > box.left - 6 && x < box.left + box.width + 6 && y > box.top - 60 && y < box.top + box.height + 60) return pot;
    return undefined;
  };
  const gesturesOf = (element: HTMLElement, potOf: () => Pot): Gesture[] => {
    let isMine = false;
    /** From the finger to the drop when it was taken; it catches up. */
    let lag = { x: 0, y: 0 };
    let finger = { x: 0, y: 0 };
    let origin = { left: 0, top: 0 };
    let isTouch = false;
    const place = (share: number): void => {
      x = finger.x + lag.x * share;
      const y = finger.y - (isTouch ? ABOVE : 0) * (1 - share) + lag.y * share;
      height.set(y);
      const pot = potOf();
      const over = under(y) ?? pot;
      if (over.element.hasAttribute("data-over") || (over === pot && !root.querySelector("[data-over]"))) return;
      mark(over === pot ? undefined : over);
      tint(over);
    };
    const near = springValue(0, { draw: place, precision: 0.004 });
    const point = (event: PointerEvent): void => {
      finger = { x: event.clientX - origin.left, y: event.clientY - origin.top };
    };
    const begin = (event: PointerEvent): void => {
      isMine = false;
      if (options.isDisabled) return;
      fall?.finish();
      if (held) letFall(held.pot);
      fall?.finish();
      const box = root.getBoundingClientRect();
      origin = { left: box.left, top: box.top };
      point(event);
      const pot = potOf();
      if (!lift(pot, event.clientX - pot.tank.getBoundingClientRect().left)) return;
      isMine = true;
      lag = { x: x - finger.x, y: height.get() - finger.y };
      near.set(1);
      near.to(0, { velocity: 0, stiffness: 340, damping: 34 });
    };
    const follow = (event: PointerEvent): void => {
      if (!isMine) return;
      point(event);
      if (!near.isMoving) near.set(0);
    };
    const end = (isCancelled: boolean): void => {
      if (!isMine) return;
      isMine = false;
      near.stop();
      if (!held) return;
      const over = isCancelled ? undefined : under(height.get());
      letFall(over ?? held.pot, over && x);
    };
    const canStart = (event: PointerEvent): boolean => {
      isTouch = event.pointerType === "touch";
      return !options.isDisabled;
    };
    return [
      attachDrag(element, {
        canStart,
        canDrag: (dx, dy) => !isMine && (!isTouch || isSideways(dx, dy)),
        onStart: begin,
        onMove: (_, event) => follow(event),
        onEnd: ({ isCancelled }) => end(isCancelled),
      }),
      attachHold(element, {
        delay: REST,
        slack: 6,
        // A mouse has nothing to scroll.
        canStart: (event) => event.pointerType !== "mouse" && !options.isDisabled,
        onHold: begin,
        onMove: follow,
        onEnd: (_, { isCancelled }) => end(isCancelled),
      }),
    ];
  };

  const read = (): void => {
    total = options.pots.reduce((sum, pot) => sum + pot.amount, 0);
    for (const { id, amount, goal } of options.pots) {
      const known = pots.get(id);
      if (known) {
        known.goal = goal;
        if (known.given === amount) {
          write(known, known.amount);
          known.water.to(levelOf(known), reducesMotion());
        } else {
          known.given = amount;
          setAmount(known, held?.pot === known ? Math.max(0, amount - held.amount) : amount);
        }
        continue;
      }
      const element = root.querySelector<HTMLElement>(`[data-pot="${CSS.escape(id)}"]`);
      if (!element) continue;
      const tank = element.querySelector<HTMLElement>("[data-pot-tank]")!;
      const pot: Pot = {
        id,
        goal,
        given: amount,
        amount,
        waiting: 0,
        element,
        tank,
        text: element.querySelector<HTMLElement>("[data-pot-amount]")!,
        water: createWater(tank, potLevel(amount, goal ?? total)),
        gestures: gesturesOf(element, () => pot),
      };
      pots.set(id, pot);
    }
    for (const [id, pot] of pots)
      if (!options.pots.some((known) => known.id === id)) {
        if (held?.pot === pot) putBack();
        for (const gesture of pot.gestures) gesture.destroy();
        stopNumberRoll(pot.text);
        pots.delete(id);
      }
    run();
  };
  let isGone = false;
  read();
  startDrawing(root, drawing);

  return {
    get amounts() {
      return Object.fromEntries([...pots.values()].map((pot) => [pot.id, pot.amount]));
    },
    get held() {
      return held?.pot.id;
    },
    press(event) {
      const element = targetOf(event)?.closest<HTMLElement>("[data-pot]");
      const pot = element && pots.get(element.dataset.pot!);
      if (!pot) return;
      if (event.type === "pointerdown") for (const gesture of pot.gestures) gesture.press(event as PointerEvent);
      else choose(pot);
    },
    key(event) {
      if (event.key !== "Escape" || !held) return;
      event.preventDefault();
      event.stopPropagation();
      putBack();
    },
    choose(id) {
      const pot = pots.get(id);
      if (pot) choose(pot);
    },
    refresh: read,
    destroy() {
      isGone = true;
      stopDrawing(root);
      height.stop();
      bulge.stop();
      for (const pot of pots.values()) {
        for (const gesture of pot.gestures) gesture.destroy();
        stopNumberRoll(pot.text);
      }
    },
  };
}
