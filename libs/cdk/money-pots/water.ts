import { createSpray } from "./spray.ts";
import { createWaves, PARTS, POINTS } from "./waves.ts";

/** Below this nobody sees the water move, and the canvas goes away. */
const STILL = 0.6;

/** The water in one pot. */
export interface Water {
  /** Where the surface is now, in pixels from the top of the tank. */
  readonly surface: number;
  /** Reads the size and the color of the tank. Once per move, never per frame. */
  measure(): void;
  /** Goes to another level, 0 to 1. `isAtOnce`: it is simply there. */
  to(level: number, isAtOnce: boolean): void;
  /** Something breaks through the surface at `x`, 0 to 1 of the width, and droplets jump out. */
  hit(x: number, force: number): void;
  /** The surface sticks to a drop above `x` and lets go little by little. */
  pull(x: number, height: number): void;
  /** Moves on by one frame. Returns whether it goes on. */
  step(seconds: number): boolean;
}

/** Water that never moves: for a tank without a canvas, or a pot without a tank. Its surface is the middle of the element. */
export function createStill(element: HTMLElement, water?: HTMLElement | null): Water {
  let height = 0;
  const still: Water = {
    get surface() {
      return height / 2;
    },
    measure() {
      height = element.clientHeight;
    },
    to(level) {
      water?.style.setProperty("height", `${level * 100}%`);
    },
    hit() {},
    pull() {},
    step: () => false,
  };
  return still;
}

/** Water with waves. They are drawn on a canvas only while something moves; at rest the style sheet draws one plain element. */
export function createWater(tank: HTMLElement, first: number): Water {
  const still = tank.querySelector<HTMLElement>("[data-pot-water]");
  const canvas = tank.querySelector<HTMLCanvasElement>("[data-pot-canvas]");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return createStill(tank, still);
  const waves = createWaves();
  const spray = createSpray();
  let level = first;
  let target = first;
  /** How fast the level changes, in parts of the height per second. */
  let rise = 0;
  let size = { width: 0, height: 0 };
  let color = "";
  let isMoving = false;

  /** Finds the still surface, in pixels from the top. */
  const surface = (): number => size.height * (1 - level);

  /** Draws the water below one line. The one behind runs the other way and is flatter. */
  const drawBody = (isBehind: boolean, alpha: number, offset: number): void => {
    const top = surface() + offset;
    context.globalAlpha = alpha;
    context.beginPath();
    context.moveTo(0, size.height);
    for (let i = 0; i < POINTS; i++) {
      const wave = isBehind ? -0.7 * waves.heights[POINTS - 1 - i]! : waves.heights[i]!;
      context.lineTo((i / (POINTS - 1)) * size.width, top + wave);
    }
    context.lineTo(size.width, size.height);
    context.fill();
  };

  /** Draws the pot as it is now. */
  const draw = (): void => {
    context.clearRect(0, 0, size.width, size.height);
    context.fillStyle = color;
    if (level <= 0) return;
    drawBody(true, 0.4, -2);
    drawBody(false, 1, 2);
    spray.draw(context);
    context.globalAlpha = 1;
  };

  /** Puts the canvas in the place of the still water. */
  const wake = (): void => {
    if (isMoving) return;
    isMoving = true;
    draw();
    tank.setAttribute("data-moving", "");
  };

  /** Puts the still water back, at its last level. */
  const rest = (): void => {
    level = target;
    rise = 0;
    waves.rest();
    spray.clear();
    if (!isMoving) return;
    isMoving = false;
    tank.removeAttribute("data-moving");
  };

  /** Moves the level towards its target, like a spring. */
  const stepLevel = (seconds: number): void => {
    const part = seconds / PARTS;
    for (let n = 0; n < PARTS; n++) {
      rise += (-90 * (level - target) - 13 * rise) * part;
      level += rise * part;
    }
  };

  const water: Water = {
    get surface() {
      return surface();
    },
    measure() {
      color = getComputedStyle(tank).color;
      const [width, height] = [tank.clientWidth, tank.clientHeight];
      if (width === size.width && height === size.height) return;
      size = { width, height };
      const density = Math.min(2, devicePixelRatio || 1);
      canvas.width = width * density;
      canvas.height = height * density;
      context.setTransform(density, 0, 0, density, 0, 0);
      if (isMoving) draw();
    },
    to(next, isAtOnce) {
      target = next;
      if (still) still.style.height = `${next * 100}%`;
      if (isAtOnce) return rest();
      if (level !== target) wake();
    },
    hit(x, force) {
      wake();
      waves.hit(x, force);
      spray.burst(x * size.width, surface() - 2);
    },
    pull(x, height) {
      if (waves.pull(x, height)) wake();
    },
    step(seconds) {
      if (!isMoving) return false;
      stepLevel(seconds);
      waves.step(seconds);
      spray.step(seconds, surface() + 6);
      const change = Math.abs(rise) * 60 + Math.abs(level - target) * 200;
      if (change + spray.count + waves.energy() < STILL) rest();
      else draw();
      return isMoving;
    },
  };
  return water;
}
