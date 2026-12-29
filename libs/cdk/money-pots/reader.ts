import { wakeDrawing } from "../effects/loop.ts";
import type { Gesture } from "../gestures/index.tsx";
import { stopNumberRoll } from "../text-transition/index.tsx";
import type { Hand } from "./hand.ts";
import type { Pot, Scene } from "./scene.ts";
import type { Shelf } from "./shelf.ts";
import type { MoneyPotsOptions, PotAmount } from "./types.ts";
import { createStill, createWater } from "./water.ts";

/** What is needed to take over the pots of the app. */
interface ReaderNeeds {
  /** The element of all pots. */
  root: HTMLElement;
  /** The options of the app, read anew each time. */
  options: MoneyPotsOptions;
  /** All pots, which are filled here. */
  shelf: Shelf;
  /** What puts a drop back when its pot goes away. */
  hand: Hand;
  /** What goes on right now. */
  scene: Scene;
  /** Attaches a finger to the button of a pot. */
  gesturesOf: (element: HTMLElement, pot: Pot) => Gesture[];
}

/** Creates the function that takes over the pots as the app and the page have them now. */
export function createReader({ root, options, shelf, hand, scene, gesturesOf }: ReaderNeeds): () => void {
  const { pots } = shelf;

  /** Takes the elements of a pot, again: a list of an app draws them anew, or later. */
  const dress = (pot: Pot, element: HTMLElement): void => {
    const glass = element.querySelector<HTMLElement>("[data-pot-tank]");
    const text = element.querySelector<HTMLElement>("[data-pot-amount]");
    const tank = glass ?? element;
    if (pot.text !== text) {
      if (pot.text) stopNumberRoll(pot.text);
      pot.text = text;
    }
    if (pot.tank !== tank) {
      pot.tank = tank;
      pot.water = glass ? createWater(glass, shelf.levelOf(pot)) : createStill(element);
      shelf.forget(pot);
    }
    if (pot.element !== element) takeButton(pot, element);
  };

  /** Lets a finger pull drops out of a button, and shows on it how the pot is. */
  const takeButton = (pot: Pot, element: HTMLElement): void => {
    pot.element = element;
    for (const gesture of pot.gestures) gesture.destroy();
    pot.gestures = gesturesOf(element, pot);
    element.setAttribute("aria-pressed", String(pot === scene.held?.pot));
    element.toggleAttribute("data-waiting", pot.waiting > 0);
  };

  /** Takes over a pot that is new. One without an element comes with a later call. */
  const add = ({ id, amount, goal }: PotAmount, element: HTMLElement): void => {
    const [tank, water] = [element, createStill(element)];
    const pot: Pot = {
      id,
      goal,
      given: amount,
      amount,
      waiting: 0,
      element,
      tank,
      water,
      text: null,
      gestures: [],
    };
    dress(pot, element);
    takeButton(pot, element);
    pots.set(id, pot);
  };

  /** Shows what the app says about a pot now. What a drop did stays on show until the app names another amount. */
  const update = (pot: Pot, { amount, goal }: PotAmount, element: HTMLElement | undefined): void => {
    pot.goal = goal;
    if (element) dress(pot, element);
    if (pot.given === amount) {
      shelf.write(pot, pot.amount);
      shelf.pour(pot);
      return;
    }
    pot.given = amount;
    const isHeld = scene.held?.pot === pot;
    shelf.setAmount(pot, isHeld ? Math.max(0, amount - scene.held!.amount) : amount);
  };

  /** Lets go of a pot that is no longer there. A drop from it ends at once. */
  const remove = (pot: Pot): void => {
    if (scene.held?.pot === pot) hand.clear();
    releasePot(pot);
    pots.delete(pot.id);
    shelf.forget(pot);
  };

  return () => {
    shelf.isReading = true;
    const given = options.pots;
    shelf.total = given.reduce((sum, pot) => sum + pot.amount, 0);
    const elements = findPots(root);
    for (const next of given) {
      const element = elements.get(next.id);
      const known = pots.get(next.id);
      if (known) update(known, next, element);
      else if (element) add(next, element);
    }
    const ids = new Set(given.map((pot) => pot.id));
    for (const pot of [...pots.values()]) if (!ids.has(pot.id)) remove(pot);
    shelf.isReading = false;
    // The places of all of them are others now.
    if (scene.held && !scene.fall) shelf.measure();
    wakeDrawing(root);
  };
}

/** Finds the buttons of all pots, by id. The first one counts when an id is there twice. */
function findPots(root: HTMLElement): Map<string, HTMLElement> {
  const elements = [...root.querySelectorAll<HTMLElement>("[data-pot]")];
  return new Map(elements.reverse().map((element) => [element.dataset.pot!, element]));
}

/** Takes the finger off a pot and ends the roll of its digits. */
export function releasePot(pot: Pot): void {
  for (const gesture of pot.gestures) gesture.destroy();
  if (pot.text) stopNumberRoll(pot.text);
}
