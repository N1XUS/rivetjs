import { directionOf, springValue } from "../gestures/index.tsx";
import type { PromoParts } from "./parts.ts";
import type { PromoState } from "./types.ts";

const GROW = { stiffness: 300, damping: 30 };
const SHRINK = { stiffness: 340, damping: 36 };

/**
 * The width of the pill. CSS gives each state its width; on the way there the skin is cut with `clip-path` and the end is moved,
 * so nothing is laid out per frame.
 */
export function createPill(root: HTMLElement, parts: PromoParts) {
  let skin: HTMLElement | null = null;
  let end: HTMLElement | null = null;
  let widest = 0;
  let target = 0;
  let direction = 1;

  const width = springValue(0, {
    pose(now) {
      const cut = `${Math.max(0, widest - now)}px`;
      const clipPath =
        direction < 0 ? `inset(0px 0px 0px ${cut} round 999px)` : `inset(0px ${cut} 0px 0px round 999px)`;
      const transform = `translate3d(${(now - target) * direction}px, 0, 0)`;
      return [
        ...(skin ? [[skin, { clipPath }] as const] : []),
        ...(end ? [[end, { transform }] as const] : []),
      ];
    },
  });

  /** Hands the width back to CSS once the pill rests. */
  const clearStyles = (): void => {
    root.removeAttribute("data-active");
    skin?.style.removeProperty("clip-path");
    skin?.style.removeProperty("width");
    end?.style.removeProperty("transform");
  };

  /** Tells the field how much room the button on show needs, whatever an app writes on it. */
  const reserveEnd = (state: PromoState): void => {
    if (state === "idle") return;
    const button = state === "accepted" ? parts.removeButton : parts.applyButton;
    if (button) parts.pill?.style.setProperty("--promo-code-end", `${button.offsetWidth}px`);
  };

  return {
    reserveEnd,
    /** Runs `change`, then moves on from the width and speed the pill has at that moment. */
    moveTo(state: PromoState, change: () => void): void {
      const from = width.isMoving ? width.get() : (parts.pill?.offsetWidth ?? 0);
      const velocity = width.isMoving ? width.velocity() : 0;
      change();
      reserveEnd(state);
      target = parts.pill?.offsetWidth ?? 0;
      direction = directionOf(root);
      if (target === from) return;

      ({ skin, end } = parts);
      widest = Math.max(from, target);
      root.setAttribute("data-active", "");
      if (skin) skin.style.width = `${widest}px`;
      const spring = state === "editing" || state === "checking" ? GROW : SHRINK;
      width.set(from);
      width.to(target, { velocity, ...spring, onRest: clearStyles });
    },

    /** Stops the motion and removes the styles it wrote. */
    destroy(): void {
      width.stop();
      clearStyles();
    },
  };
}
