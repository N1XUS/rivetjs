import { springValue } from "../gestures/index.tsx";

/** Moves the surface of the bubble, a layer of its own below the text. */
export interface SkinMotion {
  /** Grows from one box into the other. The layer has the larger one already and is cut to the smaller. */
  grow(before: DOMRect, after: DOMRect): void;
  /** Shows the whole surface at once. */
  stop(): void;
}

/** Prepares the motion of the surface of one bubble. */
export function createSkinMotion(skin: HTMLElement): SkinMotion {
  /** What is cut off at the start of the growth, in px: top, right, bottom, left. */
  let cut = [0, 0, 0, 0];
  let radius = "0";
  const grown = springValue(1, {
    precision: 0.01,
    pose: (q) => {
      const sides = cut.map((side) => `${(side * (1 - q)).toFixed(2)}px`).join(" ");
      return [[skin, { clipPath: `inset(${sides} round ${radius})` }]];
    },
  });
  const motion: SkinMotion = {
    grow(before, after) {
      cut = [
        before.top - after.top,
        after.right - before.right,
        after.bottom - before.bottom,
        before.left - after.left,
      ];
      radius = cornersOf(skin);
      grown.set(0);
      grown.to(1, { stiffness: 300, damping: 27, velocity: 0, onRest: () => (skin.style.clipPath = "") });
    },
    stop() {
      grown.stop();
      skin.style.clipPath = "";
    },
  };
  return motion;
}

/** All four corners, because they differ in a group of messages. */
function cornersOf(skin: HTMLElement): string {
  const style = getComputedStyle(skin);
  const { borderTopLeftRadius, borderTopRightRadius } = style;
  const { borderBottomRightRadius, borderBottomLeftRadius } = style;
  return `${borderTopLeftRadius} ${borderTopRightRadius} ${borderBottomRightRadius} ${borderBottomLeftRadius}`;
}
