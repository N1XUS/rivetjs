import { changesAtOnce, readText, writeText } from "../text-transition/stage.ts";
import { playSpring } from "./play-spring.ts";

const AWAY = { duration: 120, easing: "cubic-bezier(0.4, 0, 1, 1)" };
const BACK = { stiffness: 300, damping: 19 };

/** Turns the coin over when it has another symbol now. */
export function turnToSymbol(coin: HTMLElement, symbol: string): void {
  if (readText(coin) !== symbol) turnCoin(coin, () => writeText(coin, symbol));
}

/** Turns the coin over. `change` runs while it stands on its edge, where nobody sees its face. */
export function turnCoin(coin: HTMLElement, change: () => void): void {
  for (const animation of coin.getAnimations?.() ?? []) animation.cancel();
  if (changesAtOnce(coin)) return change();
  const away = coin.animate([facing(0), facing(90)], AWAY);
  /** Changes the face once, also when the turn was cut off. */
  const onEdge = (): void => {
    change();
    away.onfinish = away.oncancel = null;
  };
  away.oncancel = onEdge;
  away.onfinish = () => {
    onEdge();
    playSpring(coin, BACK, 0, (at) => facing(-90 * (1 - at)));
  };
}

/** The coin at an angle: 0 shows its face, 90 its edge. */
const facing = (degrees: number): Keyframe => ({
  transform: `perspective(160px) rotateY(${degrees}deg)`,
});
