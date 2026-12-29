import { springValue } from "../gestures/index.tsx";
import type { FallPath } from "./fall.ts";
import type { Pot } from "./scene.ts";

/** The drop as the page shows it: where it is, how big, in which color. */
export function createDrop(root: HTMLElement) {
  let drop: HTMLElement | null = null;
  let body: HTMLElement | null = null;
  let x = 0;
  const height = springValue(0, {
    pose: (y) => (drop ? [[drop, { transform: `translate(${x}px, ${y}px)` }]] : []),
  });
  const bulge = springValue(1, {
    pose: (size) => (body ? [[body, { transform: `scale(${size})` }]] : []),
    precision: 0.01,
  });

  const view = {
    /** Whether the page has a drop at all. An app may leave it out. */
    get isThere(): boolean {
      return drop !== null;
    },

    /** Pixels from the left edge of the root to the middle of the drop. */
    get x(): number {
      return x;
    },

    /** Pixels from the top edge of the root to the middle of the drop. */
    get y(): number {
      return height.get();
    },

    /** Finds the elements as the page has them now. */
    find(): void {
      drop = root.querySelector<HTMLElement>("[data-pots-drop]");
      body = drop?.querySelector<HTMLElement>("[data-pots-drop-body]") ?? null;
    },

    /** Puts the drop somewhere at once. */
    place(toX: number, toY: number): void {
      x = toX;
      height.set(toY);
    },

    /** Lets the drop float up or down to another height. */
    rise(y: number, options: Parameters<typeof height.to>[1]): void {
      height.to(y, options);
    },

    /** Shows the drop with its text, and lets it grow. It has the color of the pot from the start. */
    appear(text: string, pot: Pot): void {
      const amount = body?.querySelector<HTMLElement>("[data-pots-drop-amount]");
      if (amount) amount.textContent = text;
      if (body) {
        body.style.transition = "none";
        view.tint(pot);
        void body.offsetWidth;
        body.style.transition = "";
      }
      root.setAttribute("data-held", pot.id);
      bulge.set(0.35);
      bulge.to(1, { velocity: 0, stiffness: 380, damping: 20 });
    },

    /** Gives the drop the color of a pot. */
    tint: (pot: Pot): void =>
      body?.style.setProperty("--money-pots-drop-color", getComputedStyle(pot.tank).color),

    /** Stops the drop where it is. */
    stop: (): void => height.stop(),

    /** Lets the drop take a prepared path, and calls `onDone` at its end. Returns a function that ends the flight. */
    fly({ duration, way, shape }: FallPath, onDone: () => void): () => void {
      bulge.set(1);
      const flight = drop!.animate(way, { duration, fill: "forwards" });
      const squeeze = body?.animate(shape, { duration, fill: "forwards" });
      flight.onfinish = onDone;
      return () => {
        flight.cancel();
        squeeze?.cancel();
      };
    },

    /** Says where the drop came down. Its element is hidden by then. */
    landAt(toX: number): void {
      x = toX;
    },

    /** Takes the drop off the page. */
    hide: (): void => root.removeAttribute("data-held"),

    /** Stops all motion of the drop. */
    destroy(): void {
      height.stop();
      bulge.stop();
    },
  };
  return view;
}

/** The drop on the page, as `createDrop` makes it. */
export type Drop = ReturnType<typeof createDrop>;
