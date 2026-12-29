import { attachDrag, controlIn, reducesMotion, tick } from "../gestures/index.tsx";
import { createIce } from "./ice.ts";
import { findParts } from "./parts.ts";
import { createTurning } from "./turning.ts";
import type { PaymentCardController, PaymentCardOptions } from "./types.ts";

/**
 * A card with two faces that hangs on its vertical axis: a finger turns it, a throw spins it, and it can freeze. Buttons, links and
 * fields on a face keep their press. The markup is in CLAUDE.md.
 */
export function attachPaymentCard(root: HTMLElement, options: PaymentCardOptions): PaymentCardController {
  let parts = findParts(root);
  let drag: ReturnType<typeof attachDrag> | undefined;
  let isFrozen = false;
  const turning = createTurning(() => parts, options);
  const ice = createIce(root);

  /** Attaches the finger to the stage that is there now. */
  const holdStage = (): void => {
    drag?.destroy();
    drag = parts.stage
      ? attachDrag(parts.stage, {
          axis: "x",
          onStart() {
            turning.grab();
            root.setAttribute("data-dragging", "");
          },
          onMove: ({ x, y }) => turning.drag(x, y),
          onEnd({ vx }) {
            root.removeAttribute("data-dragging");
            turning.release(vx);
          },
        })
      : undefined;
  };

  /** Finds the parts anew: the app may add or take away one at any time. */
  const refresh = (): void => {
    const { stage } = parts;
    parts = findParts(root);
    if (parts.stage !== stage) holdStage();
  };
  holdStage();

  const controller: PaymentCardController = {
    get isBack() {
      return turning.isBack;
    },
    get angle() {
      return turning.angle;
    },
    press(event) {
      refresh();
      if (event.type === "pointerdown") return drag?.press(event as PointerEvent);
      if (event.defaultPrevented || controlIn(event.target, root)) return;
      if (!options.isSilent) tick(6);
      turning.turnTo();
    },
    turn(isBack) {
      refresh();
      turning.turnTo(isBack);
    },
    freeze(next, isInstant) {
      if (next === isFrozen) return;
      refresh();
      isFrozen = next;
      if (!next) return ice.melt(isInstant);
      ice.freeze(isInstant);
      if (!(isInstant ?? reducesMotion())) shiver(parts.body);
    },
    destroy() {
      drag?.destroy();
      turning.stop();
      ice.clear();
    },
  };
  return controller;
}

/** Shows that the frost takes hold: the card goes a hair to the left and right. */
function shiver(body: HTMLElement | null): void {
  body?.animate({ translate: ["0", "1.2px", "-1.2px", "0.8px", "-0.5px", "0"] }, { duration: 300 });
}
