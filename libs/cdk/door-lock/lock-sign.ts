import { reducesMotion, springValue } from "../gestures/index.tsx";

/** How far the shackle lifts, in units of a 24 x 24 icon. */
const LIFT = 4.2;
const NOD = 3;
const SPRING_OPEN = { velocity: 0, stiffness: 420, damping: 15 };
const SNAP_SHUT = { velocity: 0, stiffness: 620, damping: 26 };

/** The sign in the button: a glyph that nods, and the shackle of a padlock. An app may draw both again at any time. */
export function createLockSign(button: HTMLElement, isOpenAtFirst: boolean) {
  /** Finds a part of the sign by the name in its `data-lock-…` attribute. */
  const find = (name: string): HTMLElement | null => button.querySelector(`[data-lock-${name}]`);

  const lift = springValue(isOpenAtFirst ? 1 : 0, {
    precision: 0.01,
    pose(value) {
      const bow = find("bow");
      return bow ? [[bow, { transform: `translateY(${(-LIFT * value).toFixed(3)}px)` }]] : [];
    },
  });
  // Until the lock answers the shackle stays where it is, whatever the page says about its own state.
  lift.set(lift.get());

  return {
    /** Tells whether the shackle is up, or nearly. */
    isUp: (): boolean => lift.get() > 0.5,

    /** Lifts or closes the shackle, and lets the glyph nod the same way. */
    move(isUp: boolean): void {
      lift.to(isUp ? 1 : 0, isUp ? SPRING_OPEN : SNAP_SHUT);
      if (reducesMotion()) return;
      const middle = { transform: `translateY(${isUp ? -NOD : NOD}px)` };
      find("glyph")?.animate?.([{ transform: "none" }, middle, { transform: "none" }], 300);
    },

    /** Stops the shackle wherever it is on its way. */
    destroy: (): void => lift.stop(),
  };
}
