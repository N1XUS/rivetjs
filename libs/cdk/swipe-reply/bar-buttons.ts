import { directionOf, springValue } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";

const COME_UP = { stiffness: 420, damping: 18 };
const GO_DOWN = { stiffness: 420, damping: 24 };

/** The buttons in the open bar: which one is under the finger, and which one a key goes to. */
export function createBarButtons(findBar: () => HTMLElement | null, ticks: (ms: number) => void) {
  /** How far each button has come up to the finger. */
  let heights = new Map<HTMLElement, SpringValue>();
  let raised: HTMLElement | undefined;

  /** Lists all buttons of the bar, in the order of the page. */
  const list = (): HTMLElement[] => [
    ...(findBar()?.querySelectorAll<HTMLElement>("[data-reaction], [data-reaction-more]") ?? []),
  ];
  /** Lists the buttons that the app has not switched off. */
  const listUsable = (): HTMLElement[] => list().filter((button) => !isSwitchedOff(button));

  /** Gives a button the spring that lifts it, once per opened bar. */
  const heightOf = (button: HTMLElement): SpringValue => {
    const known = heights.get(button);
    if (known) return known;
    const height = springValue(0, {
      precision: 0.01,
      pose: (share) => [[button, { transform: `translateY(${-12 * share}px) scale(${1 + 0.45 * share})` }]],
    });
    heights.set(button, height);
    return height;
  };

  return {
    list,
    /** The button that is up under the finger, if there is one. */
    raised: (): HTMLElement | undefined => raised,

    /** The button for the focus: the reaction that is on the message, or the first one. */
    preferred(): HTMLElement | undefined {
      const usable = listUsable();
      return usable.find((button) => button.getAttribute("aria-pressed") === "true") ?? usable[0];
    },

    /**
     * The button nearest to `x`, unless it is switched off. Where it is laid out counts: the one under the finger has come up and
     * is larger.
     */
    at(x: number, box: DOMRect): HTMLElement | undefined {
      const bar = findBar()!;
      const scale = box.width / Math.max(1, bar.offsetWidth);
      let least = Infinity;
      let nearest: HTMLElement | undefined;
      for (const button of list()) {
        const start = box.left + leftIn(bar, button) * scale;
        const distance = Math.max(start - x, x - start - button.offsetWidth * scale, 0);
        if (distance >= least) continue;
        least = distance;
        nearest = button;
      }
      return nearest && !isSwitchedOff(nearest) ? nearest : undefined;
    },

    /** Brings a button up to the finger, and the one before it down again. */
    raise(button: HTMLElement | undefined): void {
      if (button === raised) return;
      if (raised) heights.get(raised)?.to(0, GO_DOWN);
      raised = button;
      if (!button) return;
      heightOf(button).to(1, COME_UP);
      ticks(5);
    },

    /** The button a key goes to from the focused one, nothing for other keys. */
    nextFor(key: string): HTMLElement | undefined {
      const bar = findBar()!;
      const usable = listUsable();
      const at = usable.indexOf(bar.ownerDocument.activeElement as HTMLElement);
      if (at < 0) return undefined;
      if (key === "Home") return usable[0];
      if (key === "End") return usable.at(-1);
      if (key !== "ArrowRight" && key !== "ArrowLeft") return undefined;
      const step = key === "ArrowRight" ? directionOf(bar) : -directionOf(bar);
      return usable[(at + step + usable.length) % usable.length];
    },

    /** Forgets the buttons, because the next bar has other ones. */
    forget(): void {
      raised = undefined;
      heights = new Map();
    },
  };
}

/** What flies and pops in a button: its icon, or all of it without one. */
export const iconOf = (button: HTMLElement): HTMLElement | SVGElement =>
  button.querySelector<HTMLElement | SVGElement>("[data-reaction-icon]") ?? button;

/** Tells whether the app has switched off a single button of the bar. */
export const isSwitchedOff = (button: HTMLElement): boolean =>
  button.matches(":disabled, [aria-disabled=true]");

/** Pixels from the left edge of the bar to a button in it, at any depth and before any transform. */
function leftIn(bar: HTMLElement, button: HTMLElement): number {
  let left = bar.clientLeft + button.offsetLeft;
  let parent = button.offsetParent as HTMLElement | null;
  while (parent && parent !== bar) {
    left += parent.offsetLeft + parent.clientLeft;
    parent = parent.offsetParent as HTMLElement | null;
  }
  return left;
}
