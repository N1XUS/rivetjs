// The surface of one pot: a row of points tied to their neighbours, so a falling drop sends real waves to the glass and back. Drawn on
// a canvas that only lives while something moves; at rest the pot is one plain element the style sheet draws.
//
//   [data-pot-tank]      its text colour is the colour of the water
//     [data-pot-water]   the water at rest; its height is the level
//     [data-pot-canvas]  on show while the tank has [data-moving]
import { clamp } from "../gestures/index.tsx";

const POINTS = 28;
/** Parts of a frame. The ties are stiff. */
const PARTS = 4;

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
}

export interface Water {
  /** Where the surface is now, in pixels from the top of the tank. */
  readonly surface: number;
  readonly width: number;
  /** Reads the size and the colour of the tank. Once per move, never per frame. */
  measure(): void;
  /** The level it goes to, 0 to 1. `isAtOnce`: it is simply there. */
  to(level: number, isAtOnce: boolean): void;
  /** Something breaks through the surface at `x`, 0 to 1 of the width. */
  hit(x: number, force: number, withSpray: boolean): void;
  /** The surface sticks to a drop above `x` and lets go little by little. */
  pull(x: number, height: number): void;
  /** One frame. Returns whether it goes on. */
  step(seconds: number): boolean;
  rest(): void;
}

export function createWater(tank: HTMLElement, first: number): Water {
  const still = tank.querySelector<HTMLElement>("[data-pot-water]")!;
  const canvas = tank.querySelector<HTMLCanvasElement>("[data-pot-canvas]")!;
  const context = canvas.getContext("2d")!;
  const height = new Float32Array(POINTS);
  const speed = new Float32Array(POINTS);
  let level = first;
  let target = first;
  let rise = 0;
  let spray: Droplet[] = [];
  let pulled: { x: number; height: number } | undefined;
  let size = { width: 0, height: 0 };
  let color = "";
  let isMoving = false;

  const surface = (): number => size.height * (1 - level);
  const wave = (direction: 1 | -1, alpha: number, offset: number): void => {
    const top = surface() + offset;
    context.globalAlpha = alpha;
    context.beginPath();
    context.moveTo(0, size.height);
    for (let i = 0; i < POINTS; i++) context.lineTo((i / (POINTS - 1)) * size.width, top + (direction > 0 ? height[i]! : -0.7 * height[POINTS - 1 - i]!));
    context.lineTo(size.width, size.height);
    context.fill();
  };
  const draw = (): void => {
    context.clearRect(0, 0, size.width, size.height);
    context.fillStyle = color;
    if (level <= 0) return;
    wave(-1, 0.4, -2);
    wave(1, 1, 2);
    for (const drop of spray) {
      context.globalAlpha = clamp(drop.life, 0, 1);
      context.beginPath();
      context.arc(drop.x, drop.y, drop.radius, 0, 7);
      context.fill();
    }
    context.globalAlpha = 1;
  };
  const wake = (): void => {
    if (isMoving) return;
    isMoving = true;
    draw();
    tank.setAttribute("data-moving", "");
  };
  const rest = (): void => {
    level = target;
    rise = 0;
    height.fill(0);
    speed.fill(0);
    spray = [];
    pulled = undefined;
    if (!isMoving) return;
    isMoving = false;
    tank.removeAttribute("data-moving");
  };

  return {
    get surface() {
      return surface();
    },
    get width() {
      return size.width;
    },
    measure() {
      color = getComputedStyle(tank).color;
      const width = tank.clientWidth;
      const tall = tank.clientHeight;
      if (width === size.width && tall === size.height) return;
      size = { width, height: tall };
      const density = Math.min(2, devicePixelRatio || 1);
      canvas.width = width * density;
      canvas.height = tall * density;
      context.setTransform(density, 0, 0, density, 0, 0);
      if (isMoving) draw();
    },
    to(next, isAtOnce) {
      target = next;
      still.style.height = `${next * 100}%`;
      if (isAtOnce) return rest();
      if (level !== target) wake();
    },
    hit(x, force, withSpray) {
      wake();
      for (let i = 0; i < POINTS; i++) {
        const away = (i / (POINTS - 1) - x) / 0.13;
        speed[i]! += force * Math.exp(-away * away) * (1 - 0.9 * away * away);
      }
      if (!withSpray) return;
      for (let i = 0; i < 9; i++)
        spray.push({
          x: x * size.width + (Math.random() - 0.5) * 16,
          y: surface() - 2,
          vx: (Math.random() - 0.5) * 150,
          vy: -90 - Math.random() * 150,
          radius: 1.5 + Math.random() * 2.6,
          life: 1,
        });
    },
    pull(x, up) {
      pulled = up > 0.4 ? { x, height: up } : undefined;
      if (pulled) wake();
    },
    step(seconds) {
      if (!isMoving) return false;
      const part = seconds / PARTS;
      for (let n = 0; n < PARTS; n++) {
        rise += (-90 * (level - target) - 13 * rise) * part;
        level += rise * part;
        for (let i = 0; i < POINTS; i++) {
          const before = height[Math.max(0, i - 1)]!;
          const after = height[Math.min(POINTS - 1, i + 1)]!;
          speed[i]! += ((before + after - 2 * height[i]!) * 2600 - 34 * height[i]! - 2.6 * speed[i]!) * part;
        }
        for (let i = 0; i < POINTS; i++) height[i]! += speed[i]! * part;
        if (!pulled) continue;
        for (let i = 0; i < POINTS; i++) {
          const away = (i / (POINTS - 1) - pulled.x) / 0.16;
          const near = Math.exp(-away * away);
          height[i]! += (-pulled.height * near - height[i]!) * Math.min(1, part * 26) * near;
        }
      }
      if (pulled && (pulled.height *= Math.exp(-6 * seconds)) < 0.4) pulled = undefined;
      const top = surface() + 6;
      spray = spray.filter((drop) => {
        drop.vy += 900 * seconds;
        drop.x += drop.vx * seconds;
        drop.y += drop.vy * seconds;
        drop.life -= seconds * 1.1;
        return drop.life > 0 && drop.y < top;
      });
      let energy = Math.abs(rise) * 60 + Math.abs(level - target) * 200 + spray.length + (pulled ? 1 : 0);
      for (let i = 0; i < POINTS; i++) energy += Math.abs(height[i]!) * 0.2 + Math.abs(speed[i]!) * 0.02;
      if (energy < 0.6) rest();
      else draw();
      return isMoving;
    },
    rest,
  };
}
