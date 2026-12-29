import { clamp } from "../gestures/index.tsx";

/** How many droplets one drop throws up. */
const COUNT = 9;
/** Pulls the droplets down, in pixels per second squared. */
const WEIGHT = 900;

/** One droplet in the air above the water. Places are pixels from the corner of the tank. */
interface Droplet {
  /** Place from the left edge. */
  x: number;
  /** Place from the top edge. */
  y: number;
  /** Speed to the right, in pixels per second. */
  speedX: number;
  /** Speed downwards, in pixels per second. */
  speedY: number;
  /** Half of its width, in pixels. */
  radius: number;
  /** How long it is still seen: 1 at the start, gone at 0. */
  life: number;
}

/** The droplets that jump out of the water where a drop falls in. */
export function createSpray() {
  let droplets: Droplet[] = [];
  return {
    /** How many droplets are in the air. */
    get count(): number {
      return droplets.length;
    },

    /** Throws droplets up from one place. */
    burst(x: number, y: number): void {
      for (let i = 0; i < COUNT; i++)
        droplets.push({
          x: x + (Math.random() - 0.5) * 16,
          y,
          speedX: (Math.random() - 0.5) * 150,
          speedY: -90 - Math.random() * 150,
          radius: 1.5 + Math.random() * 2.6,
          life: 1,
        });
    },

    /** Moves on by one frame. What falls below `bottom` is water again. */
    step(seconds: number, bottom: number): void {
      droplets = droplets.filter((droplet) => {
        droplet.speedY += WEIGHT * seconds;
        droplet.x += droplet.speedX * seconds;
        droplet.y += droplet.speedY * seconds;
        droplet.life -= seconds * 1.1;
        return droplet.life > 0 && droplet.y < bottom;
      });
    },

    /** Draws the droplets with the color that is set. */
    draw(context: CanvasRenderingContext2D): void {
      for (const droplet of droplets) {
        context.globalAlpha = clamp(droplet.life, 0, 1);
        context.beginPath();
        context.arc(droplet.x, droplet.y, droplet.radius, 0, 7);
        context.fill();
      }
    },

    /** Takes all droplets out of the air. */
    clear(): void {
      droplets = [];
    },
  };
}
