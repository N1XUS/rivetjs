// A card with two faces that hangs on its vertical axis. A finger turns it, a throw spins it, and it comes to rest on a face.
//
//   [data-card-stage]              perspective; the finger works here
//     [data-card-body]             preserve-3d; the only thing that turns
//       [data-card-face="front"]   [data-card-frost] in each face, empty: the canvas comes when the card freezes
//       [data-card-face="back"]    turned by rotateY(180deg) in CSS
//
// Safari keeps parts of a face visible that looks away, so the faces change by `visibility` while the card stands on its edge.
import { attachDrag, clamp, reducesMotion, springSamples, springValue, tick } from "../gestures/index.tsx";
import { drawFrost, FROST_HEIGHT, FROST_WIDTH, growFrost, type Stroke } from "./frost.ts";

export interface PaymentCardOptions {
  /**
   * It is on its way to this face: a press, a throw, or the finger took it over the edge. The moment to ask for what is on the
   * back.
   */
  onAim?: (isBack: boolean) => void;
  /** The other face can be seen now. */
  onTurn?: (isBack: boolean) => void;
  /** It lies still. The moment to take away what was on the back. */
  onRest?: (isBack: boolean) => void;
  /** No ticks in the hand. */
  isSilent?: boolean;
}

export interface PaymentCardController {
  /** The back can be seen. */
  readonly isBack: boolean;
  /** Degrees. Grows with every turn. */
  readonly angle: number;
  /** Hand over a `pointerdown` on the stage that came before the controller, or a `click` on it. */
  press(event: PointerEvent | MouseEvent): void;
  /** Turns to a face; without an argument to the other one. */
  turn(isBack?: boolean): void;
  /** Lets frost grow in from the edges, or melts it. `isInstant`: it was frozen already. */
  freeze(isFrozen: boolean, isInstant?: boolean): void;
  destroy(): void;
}

/** Degrees per pixel of the finger. */
const GEAR = 0.62;
/** Degrees per second. Faster, and nobody sees a card any more. */
const FASTEST = 1700;
/** A throw lands where this much of its speed, in seconds, would take it. */
const REACH = 0.24;
const TILT = 14;
const GROW = 1150;
const MELT = 500;
/** Canvas pixels per unit. */
const DENSITY = 2;

const looksAway = (angle: number): boolean => Math.abs(Math.round(angle / 180)) % 2 === 1;

export function attachPaymentCard(root: HTMLElement, options: PaymentCardOptions): PaymentCardController {
  const stage = root.querySelector<HTMLElement>("[data-card-stage]")!;
  const body = stage.querySelector<HTMLElement>("[data-card-body]")!;
  const front = body.querySelector<HTMLElement>('[data-card-face="front"]')!;
  const back = body.querySelector<HTMLElement>('[data-card-face="back"]')!;
  const view = root.ownerDocument.defaultView!;

  let isBack = false;
  let aim = false;
  /** Where it lies, or flies to. */
  let goal = 0;

  /* The tilt has no value of its own: it is read along with the angle, which moves the same element. */
  let tilts: readonly number[] = [0];
  let since = 0;
  const tiltAt = (ms: number): number => tilts[Math.min(tilts.length - 1, Math.round(ms * 0.06))]!;
  const transformOf = (angle: number, tilt: number): string => `rotateY(${angle.toFixed(2)}deg) rotateX(${tilt.toFixed(2)}deg)`;
  const spin = springValue(0, {
    precision: 0.4,
    pose(angle, ms) {
      const away = looksAway(angle);
      return [
        [body, { transform: transformOf(angle, tiltAt(ms)) }],
        [front, { visibility: away ? "hidden" : "visible" }],
        [back, { visibility: away ? "visible" : "hidden" }],
      ];
    },
    follow(angle) {
      const away = looksAway(angle);
      if (away === isBack) return;
      isBack = away;
      options.onTurn?.(away);
    },
  });

  const aimAt = (next: boolean): void => {
    if (next === aim) return;
    aim = next;
    options.onAim?.(next);
  };
  /** Takes it out of the air, with the tilt of the next picture: `spin.stop()` gives the angle of that one. */
  const grab = (): number => {
    const tilt = tiltAt(performance.now() - since + 1000 / 60);
    tilts = [tilt];
    spin.stop();
    return tilt;
  };
  const go = (target: number, spring: { velocity?: number; stiffness: number; damping: number }): void => {
    const velocity = spring.velocity ?? spin.velocity();
    const tilt = grab();
    goal = target;
    if (!reducesMotion()) tilts = springSamples(tilt, 0, { stiffness: 120, damping: 16, precision: 0.1 });
    const samples = springSamples(spin.get(), target, { ...spring, velocity, precision: 0.4 });
    // Both end together, or the tilt would jump at the end.
    while (samples.length < tilts.length) samples.push(target);
    since = performance.now();
    aimAt(looksAway(target));
    spin.to(target, {
      samples,
      onRest() {
        tilts = [0];
        // Many turns later the numbers are still small.
        if (Math.abs(target) >= 360) {
          goal = target % 360;
          spin.set(goal);
        }
        options.onRest?.(looksAway(target));
      },
    });
    // What stays when the flight is over is level.
    body.style.transform = transformOf(goal, 0);
  };
  const turn = (next = !aim): void => {
    if (next === aim && !spin.isMoving && goal === spin.get()) return;
    let target = goal;
    if (spin.isMoving) {
      // Pressed again on the way: it goes to the nearer place where the wanted face shows.
      const half = next ? 180 : 0;
      target = Math.round((spin.get() - half) / 360) * 360 + half;
    } else if (next !== aim) target = goal + 180;
    go(target, { stiffness: 90, damping: 14 });
  };

  let from = 0;
  let lean = 0;
  const drag = attachDrag(stage, {
    axis: "x",
    onStart() {
      lean = grab();
      from = spin.get();
      root.setAttribute("data-dragging", "");
    },
    onMove({ x, y }) {
      tilts = [clamp(lean - y * 0.12, -TILT, TILT)];
      const angle = from + x * GEAR;
      aimAt(looksAway(angle));
      spin.set(angle);
    },
    onEnd({ vx }) {
      root.removeAttribute("data-dragging");
      const velocity = clamp(vx * GEAR, -FASTEST, FASTEST);
      go(Math.round((spin.get() + velocity * REACH) / 180) * 180, { velocity, stiffness: 70, damping: 11 });
    },
  });

  /* Frost */
  let layers: CanvasRenderingContext2D[] = [];
  let strokes: Stroke[] | undefined;
  let frame = 0;
  let isFrozen = false;
  const clear = (): void => {
    view.cancelAnimationFrame(frame);
    for (const layer of layers) layer.canvas.remove();
    layers = [];
  };
  const freeze = (next: boolean, isInstant = reducesMotion()): void => {
    if (next === isFrozen) return;
    isFrozen = next;
    if (!next) {
      view.cancelAnimationFrame(frame);
      const old = layers;
      layers = [];
      for (const { canvas } of old) {
        if (isInstant) canvas.remove();
        else
          canvas.animate({ opacity: [1, 0] }, { duration: MELT, easing: "ease-out", fill: "forwards" }).finished.then(
            () => canvas.remove(),
            () => canvas.remove(),
          );
      }
      return;
    }
    clear();
    strokes ??= growFrost();
    for (const slot of body.querySelectorAll<HTMLElement>("[data-card-frost]")) {
      const canvas = root.ownerDocument.createElement("canvas");
      canvas.width = FROST_WIDTH * DENSITY;
      canvas.height = FROST_HEIGHT * DENSITY;
      slot.append(canvas);
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.scale(DENSITY, DENSITY);
      context.lineCap = "round";
      context.strokeStyle = view.getComputedStyle(slot).color;
      layers.push(context);
    }
    const all = strokes;
    const last = all.at(-1)![4];
    const start = performance.now();
    let drawn = 0;
    const draw = (now: number): void => {
      const part = isInstant ? 1 : clamp((now - start) / GROW, 0, 1);
      const time = (1 - (1 - part) ** 1.6) * last;
      let next = drawn;
      while (next < all.length && all[next]![4] <= time) next++;
      if (part === 1) next = all.length;
      for (const layer of layers) drawFrost(layer, all, drawn, next);
      drawn = next;
      if (part < 1) frame = view.requestAnimationFrame(draw);
    };
    draw(start);
    // It takes hold: two hairs to the left and right.
    if (!isInstant) body.animate({ translate: ["0", "1.2px", "-1.2px", "0.8px", "-0.5px", "0"] }, { duration: 300 });
  };

  return {
    get isBack() {
      return isBack;
    },
    get angle() {
      return spin.get();
    },
    press(event) {
      if (event.type === "pointerdown") return drag.press(event as PointerEvent);
      if (event.defaultPrevented || (event.target as Element).closest("button, a, input")) return;
      if (!options.isSilent) tick(6);
      turn();
    },
    turn,
    freeze,
    destroy() {
      drag.destroy();
      grab();
      clear();
    },
  };
}
