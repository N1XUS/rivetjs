import { createCardPlace } from "./card-place.ts";
import { attachFingers } from "./fingers.ts";
import type { CardMotion } from "./let-go.ts";
import { createParts } from "./parts.ts";
import { createPositions } from "./positions.ts";
import { HELD } from "./pull-way.ts";
import { createRefresh } from "./refresh.ts";
import { attachScroll } from "./scroll-arrival.ts";
import type { LayeredCardController, LayeredCardOptions, LayeredCardPosition } from "./types.ts";
import { attachWheel } from "./wheel.ts";

const controllers = new WeakMap<HTMLElement, LayeredCardController>();

/** Lets a card scroll over a layer that stays, in the markup described in CLAUDE.md. Scrolling itself is the browser's. */
export function attachLayeredCard(
  root: HTMLElement,
  options: LayeredCardOptions = {},
): LayeredCardController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const parts = createParts(root);
  const first = (root.getAttribute("data-position") as LayeredCardPosition | null) ?? "rest";

  const positions = createPositions(parts, { options, place: () => place, onGo: () => wheel.cancelWait() });
  const place = createCardPlace(parts, {
    isBack: () => positions.now() === "back",
    onRest: positions.arrive,
    onProgress: options.onProgress,
  });
  const refresh = createRefresh(parts, place, positions, options);
  const motion: CardMotion = { parts, place, positions, refresh, options };
  const fingers = attachFingers(motion, () => wheel.cancelWait());
  const wheel = attachWheel(motion);
  const releaseScroll = attachScroll(motion);

  /** Brings the card back from behind the layer with Escape. */
  const key = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || positions.now() !== "back" || event.defaultPrevented) return;
    event.preventDefault();
    if (positions.ask("rest")) positions.go("rest");
  };
  root.addEventListener("keydown", key);

  /** Keeps a card that is full or away where it is when the sizes change. */
  const keepPosition = (wasFull: boolean): void => {
    const position = positions.now();
    if (position === "rest" || place.isMoving() || root.hasAttribute("data-moving")) return;
    if (position === "back") return positions.go("back", true);
    const { full } = place.sizes();
    if (!wasFull || parts.view.scrollTop >= full) return;
    place.put(full);
    place.rest();
  };
  const resize = new ResizeObserver(() => {
    const wasFull = place.progress() === 1;
    place.measure();
    keepPosition(wasFull);
    place.report();
  });
  resize.observe(parts.view);

  place.measure();
  if (first !== "rest") positions.go(first, true);
  else if (refresh.isBusy()) {
    place.putCard(-HELD);
    place.hold();
  } else place.report();

  /** The position the title leads to from where the card is, also halfway. */
  const opposite = (): LayeredCardPosition => {
    if (place.isFront()) return positions.now() === "back" ? "rest" : "back";
    const isUp = place.isMoving() ? place.target() > 0 : place.progress() > 0.5;
    return isUp ? "rest" : "full";
  };

  const controller: LayeredCardController = {
    get position() {
      return positions.now();
    },
    get isRefreshing() {
      return refresh.isBusy();
    },
    go(next, { isInstant } = {}) {
      if (next !== positions.now()) positions.go(next, isInstant);
    },
    toggle() {
      const waitsUnderRing = refresh.isBusy() && place.offset() > 0 && !place.isFront();
      if (waitsUnderRing) return;
      const next = opposite();
      // Halfway the position is still the last one it had: going there is no change, but the card has to move.
      if (positions.ask(next)) positions.go(next);
    },
    refresh: () => refresh.start(),
    setRefreshing: (isOn) => refresh.setBusy(isOn),
    press: fingers.press,
    cancel: fingers.cancel,
    destroy() {
      refresh.destroy();
      fingers.destroy();
      wheel.destroy();
      place.stop();
      resize.disconnect();
      releaseScroll();
      root.removeEventListener("keydown", key);
      for (const name of ["data-moving", "data-armed", "data-full"]) root.removeAttribute(name);
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}
