import { wakeDrawing } from "../effects/loop.ts";
import type { Drawing } from "../effects/loop.ts";
import { reducesMotion } from "../gestures/index.tsx";
import { rollNumber } from "../text-transition/index.tsx";
import { potLevel } from "./level.ts";
import type { Box, Pot, Scene } from "./scene.ts";
import type { MoneyPotsOptions } from "./types.ts";

/** From one digit of an amount to the next, in milliseconds. */
const EACH_DIGIT = 26;
/** The longest step of the water, in seconds: after a pause it does not jump. */
const LONGEST_FRAME = 0.034;
/** Around a glass a drop still falls into it, in pixels to each side. */
const REACH = { x: 6, y: 60 };
const NOWHERE: Box = { left: 0, top: 0, width: 0, height: 0 };

/** All pots together: what is in them, where they stand, and what they show. */
export function createShelf(root: HTMLElement, options: MoneyPotsOptions, scene: Scene) {
  const pots = new Map<string, Pot>();
  /** Read when a drop is taken, not while it moves. */
  let boxes = new Map<Pot, Box>();
  /** The pot under the drop, when that is not its own. */
  let marked: Pot | undefined;

  /** Runs the water of all pots. It sleeps when the last surface is still, off screen and in a hidden tab. */
  const drawing: Drawing = {
    interval: 0,
    draw(delta) {
      let goesOn = false;
      for (const pot of pots.values()) if (pot.water.step(Math.min(LONGEST_FRAME, delta))) goesOn = true;
      return goesOn;
    },
    resize: () => measureWater(),
    recheck: () => measureWater(),
  };
  /** Reads the size and the color of all glasses. */
  const measureWater = (): void => {
    for (const pot of pots.values()) pot.water.measure();
  };

  const shelf = {
    pots,
    drawing,
    /** All the money the app has put into the pots. */
    total: 0,
    /** While other pots are taken over nothing is told: an app must not write a signal while it draws a list. */
    isReading: false,

    /** What is in the pots, by id. */
    get amounts(): Record<string, number> {
      return Object.fromEntries([...pots.values()].map((pot) => [pot.id, pot.amount]));
    },

    /** Tells the app what the pots show now. */
    tell(): void {
      const waiting = [...pots.values()].filter((pot) => pot.waiting > 0).map((pot) => pot.id);
      options.onState?.({ amounts: shelf.amounts, held: scene.held?.pot.id, waiting });
    },

    /** Finds the level that shows what is in a pot. */
    levelOf: (pot: Pot): number => potLevel(pot.amount, pot.goal ?? shelf.total),

    /** Tells whether a pot neither gives nor takes. */
    isOff: (pot: Pot): boolean => Boolean(options.isDisabled) || pot.element.matches(":disabled"),

    /** Writes the amount of a pot. Its digits roll from the amount before. */
    write(pot: Pot, previousValue: number): void {
      if (pot.text)
        rollNumber(pot.text, options.format(pot.amount), {
          value: pot.amount,
          previousValue,
          decimal: options.decimal ?? ".",
          motion: "step",
          stagger: EACH_DIGIT,
        });
      pot.element.setAttribute("aria-label", options.describe(pot.id, pot.amount));
      pot.element.toggleAttribute("data-done", pot.goal !== undefined && pot.amount >= pot.goal);
    },

    /** Lets the water of a pot go to its level. */
    pour: (pot: Pot): void => pot.water.to(shelf.levelOf(pot), reducesMotion()),

    /** Puts another amount into a pot, and shows it. */
    setAmount(pot: Pot, amount: number): void {
      const previousValue = pot.amount;
      pot.amount = amount;
      shelf.write(pot, previousValue);
      shelf.pour(pot);
      wakeDrawing(root);
      if (!shelf.isReading) shelf.tell();
    },

    /** Finds out where all glasses are. */
    measure(): void {
      const own = root.getBoundingClientRect();
      boxes = new Map(
        [...pots.values()].map((pot) => {
          pot.water.measure();
          const { left, top, width, height } = pot.tank.getBoundingClientRect();
          return [pot, { left: left - own.left, top: top - own.top, width, height }];
        }),
      );
    },

    /** Gives the place of a glass, measured when it has to be. */
    boxOf(pot: Pot): Box {
      if (!boxes.has(pot)) shelf.measure();
      return boxes.get(pot) ?? NOWHERE;
    },

    /** Finds the surface of the water, in pixels from the top of the root. */
    surfaceOf: (pot: Pot): number => shelf.boxOf(pot).top + pot.water.surface,

    /** Forgets where a pot is, because it has another element or is gone. */
    forget(pot: Pot): void {
      boxes.delete(pot);
      if (marked === pot) marked = undefined;
    },

    /** Finds the pot a drop at this place would fall into. */
    under(x: number, y: number): Pot | undefined {
      for (const [pot, box] of boxes) {
        const isBeside = x > box.left - REACH.x && x < box.left + box.width + REACH.x;
        const isInHeight = y > box.top - REACH.y && y < box.top + box.height + REACH.y;
        if (isBeside && isInHeight && !shelf.isOff(pot)) return pot;
      }
      return undefined;
    },

    /** The pot that is marked as the one under the drop. */
    get marked(): Pot | undefined {
      return marked;
    },

    /** Marks the pot under the drop, and the one it was taken from. */
    mark(over?: Pot): void {
      marked = over;
      for (const pot of pots.values()) {
        pot.element.toggleAttribute("data-over", pot === over);
        pot.element.setAttribute("aria-pressed", String(pot === scene.held?.pot));
      }
    },
  };
  return shelf;
}

/** All pots together, as `createShelf` makes them. */
export type Shelf = ReturnType<typeof createShelf>;
