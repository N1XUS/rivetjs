import { startDrawing, stopDrawing } from "../effects/loop.ts";
import { targetOf } from "../gestures/index.tsx";
import { attachFinger } from "./finger.ts";
import { createHand } from "./hand.ts";
import { createReader, releasePot } from "./reader.ts";
import type { Scene } from "./scene.ts";
import { createShelf } from "./shelf.ts";
import type { MoneyPotsController, MoneyPotsOptions } from "./types.ts";

/**
 * Money in a few glasses. A drop is pulled out of one and falls into another, or a pot is pressed and then another one. What is in the
 * drop is in no pot, and it always lands somewhere. The markup is in CLAUDE.md; any part may be missing or come later.
 */
export function attachMoneyPots(root: HTMLElement, options: MoneyPotsOptions): MoneyPotsController {
  const scene: Scene = { held: undefined, fall: undefined, isGone: false };
  const shelf = createShelf(root, options, scene);
  const hand = createHand(root, options, shelf, scene);
  const read = createReader({
    root,
    options,
    shelf,
    hand,
    scene,
    gesturesOf: (element, pot) => attachFinger(element, pot, { root, shelf, hand, scene }),
  });
  read();
  startDrawing(root, shelf.drawing);

  const controller: MoneyPotsController = {
    get amounts() {
      return shelf.amounts;
    },
    get held() {
      return scene.held?.pot.id;
    },
    press(event) {
      const element = targetOf(event)?.closest<HTMLElement>("[data-pot]");
      const pot = element && shelf.pots.get(element.dataset.pot!);
      if (!pot) return;
      if (event.type !== "pointerdown") return hand.choose(pot);
      for (const gesture of pot.gestures) gesture.press(event as PointerEvent);
    },
    key(event) {
      if (event.key !== "Escape" || !scene.held) return;
      event.preventDefault();
      event.stopPropagation();
      hand.putBack();
    },
    choose(id) {
      const pot = shelf.pots.get(id);
      if (pot) hand.choose(pot);
    },
    move(from, to, amount) {
      const [source, target] = [shelf.pots.get(from), shelf.pots.get(to)];
      const canMove = source && target && source !== target && !shelf.isOff(source) && !shelf.isOff(target);
      return canMove ? hand.move(source, target, amount) : Promise.resolve(false);
    },
    refresh() {
      read();
      shelf.tell();
    },
    destroy() {
      scene.isGone = true;
      scene.held?.done?.(false);
      scene.held = undefined;
      scene.fall = undefined;
      stopDrawing(root);
      hand.drop.hide();
      hand.drop.destroy();
      for (const pot of shelf.pots.values()) releasePot(pot);
    },
  };
  return controller;
}
