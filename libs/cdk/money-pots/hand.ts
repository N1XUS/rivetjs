import { clamp, reducesMotion, tick } from "../gestures/index.tsx";
import { askApp } from "./answer.ts";
import { createDrop } from "./drop.ts";
import { planFall } from "./fall.ts";
import type { Held, Pot, Scene } from "./scene.ts";
import type { Shelf } from "./shelf.ts";
import type { MoneyPotsOptions } from "./types.ts";

/** The drop hangs this far above a finger, or nobody would see it. A mouse hides nothing: there it is on the pointer. */
export const ABOVE = 26;
/** A drop leaves a glass at least this far from its sides, in pixels. */
const INSET = 24;
/** Between the two presses that `move` stands for, in milliseconds. */
const LOOK = 320;

/** How a drop is taken out of a pot. */
interface LiftOptions {
  /** Pixels from the left edge of the glass. @default its middle */
  at?: number;
  /** How much, in the smallest unit. @default one drop */
  amount?: number;
  /** Whether the app hears nothing of it. */
  isQuiet?: boolean;
  /** Whether nobody took it: a move did not work out. */
  isBack?: boolean;
}

/** Takes drops out of pots, holds them in the air and lets them fall. */
export function createHand(root: HTMLElement, options: MoneyPotsOptions, shelf: Shelf, scene: Scene) {
  const drop = createDrop(root);

  /** Gives a short tick in the hand, unless the app wants none. */
  const feel = (length: number): void => {
    if (!options.isSilent) tick(length);
  };

  /** Shows that there is nothing to take. */
  const refuse = (pot: Pot): void => {
    feel(20);
    if (!reducesMotion())
      pot.element.animate(
        { translate: ["0", "-6px", "5px", "-4px", "2px", "0"] },
        { duration: 320, easing: "ease-out" },
      );
    options.onEvent?.({ type: "refuse", from: pot.id });
  };

  /** Takes a drop out of a pot. Returns `false` when there is nothing in it. */
  const lift = (pot: Pot, how: LiftOptions = {}): boolean => {
    const wanted = how.amount ?? options.drop;
    scene.fall?.finish();
    drop.find();
    const amount = Math.min(wanted, pot.amount);
    if (amount <= 0) {
      refuse(pot);
      return false;
    }
    shelf.measure();
    const box = shelf.boxOf(pot);
    const inside = clamp(how.at ?? box.width / 2, INSET, Math.max(INSET, box.width - INSET));
    scene.held = { pot, amount };
    drop.place(box.left + inside, shelf.surfaceOf(pot));
    drop.appear(options.format(amount), pot);
    if (!reducesMotion()) {
      const place = clamp(inside / box.width, 0.2, 0.8);
      pot.water.pull(place, 12);
      pot.water.hit(place, 140);
    }
    shelf.setAmount(pot, pot.amount - amount);
    shelf.mark();
    if (how.isBack) return true;
    feel(8);
    if (!how.isQuiet) options.onEvent?.({ type: "lift", from: pot.id, amount });
    return true;
  };

  /** Lets waves run from where the drop came down. A big one makes bigger waves. */
  const splash = (target: Pot, { pot: source, amount }: Held): void => {
    if (reducesMotion()) return;
    const box = shelf.boxOf(target);
    const all = target.goal ?? (shelf.total || 1);
    const force = target === source ? 170 : 220 + Math.min(200, (800 * amount) / all);
    target.water.hit(clamp((drop.x - box.left) / box.width, 0, 1), force);
  };

  /** Puts the drop into a pot, and tells the app. */
  const land = (target: Pot, isBack: boolean): void => {
    const held = scene.held!;
    const { pot: source, amount, to: wanted, done } = held;
    scene.held = undefined;
    drop.hide();
    shelf.mark();
    splash(target, held);
    shelf.setAmount(target, target.amount + amount);
    feel(14);
    if (target !== wanted) done?.(false);
    if (target === source) return options.onEvent?.({ type: "return", from: source.id, amount });
    if (isBack) return;
    options.onEvent?.({ type: "move", from: source.id, to: target.id, amount });
    askApp({ source, target, amount, done }, { options, shelf, scene, giveBack });
  };

  /** Lets the drop fall into a pot. `at`: pixels from the left edge of the root, the middle of the glass without it. */
  const letFall = (target: Pot, at?: number, isBack = false): void => {
    if (!scene.held) return;
    const box = shelf.boxOf(target);
    const from = { x: drop.x, y: drop.y };
    drop.stop();
    const middle = box.left + box.width / 2;
    const to = {
      x: clamp(at ?? middle, box.left + ABOVE, box.left + box.width - ABOVE),
      y: shelf.surfaceOf(target) + 6,
    };
    scene.held.pot.water.pull(0, 0);
    root.toggleAttribute("data-falling", true);
    drop.tint(target);
    let endFlight: (() => void) | undefined;
    /** Lets the drop land, once: at the end of its way, or when somebody cannot wait for it. */
    const finish = (): void => {
      if (!scene.fall) return;
      scene.fall = undefined;
      root.removeAttribute("data-falling");
      endFlight?.();
      drop.landAt(to.x);
      land(target, isBack);
    };
    scene.fall = { finish };
    if (reducesMotion() || !drop.isThere) return finish();
    endFlight = drop.fly(planFall(from, to, box), finish);
  };

  /** Brings back what the app could not move: the drop leaves the pot again and flies over both glasses. */
  const giveBack = (target: Pot, source: Pot, amount: number): void => {
    if (scene.held || scene.fall || reducesMotion()) {
      shelf.setAmount(target, target.amount - amount);
      shelf.setAmount(source, source.amount + amount);
      return;
    }
    if (!lift(target, { amount, isBack: true })) return;
    const top = Math.min(shelf.boxOf(target).top, shelf.boxOf(source).top) + 20;
    drop.rise(top, {
      velocity: 0,
      stiffness: 300,
      damping: 26,
      onRest: () => letFall(source, undefined, true),
    });
  };

  /** Lets the drop wait in the middle of the glass, above the water. */
  const waitAbove = (pot: Pot): void =>
    drop.rise(shelf.boxOf(pot).top + ABOVE + 8, { stiffness: 150, damping: 14 });

  const hand = {
    drop,
    lift,
    letFall,

    /** Puts the drop back into its pot, unless it is falling already. */
    putBack(): void {
      if (scene.held && !scene.fall) letFall(scene.held.pot);
    },

    /** Ends at once whatever is in the air: it lands where it falls, or in its own pot. */
    clear(): void {
      scene.fall?.finish();
      hand.putBack();
      scene.fall?.finish();
    },

    /** Takes a drop out of a pot, or lets the one in the air fall into it. */
    choose(pot: Pot): void {
      if (shelf.isOff(pot)) return;
      scene.fall?.finish();
      if (scene.held) return letFall(pot);
      if (lift(pot)) waitAbove(pot);
    },

    /** Moves money the way two presses do. The promise says whether it is in the other pot. */
    move: (source: Pot, target: Pot, amount?: number): Promise<boolean> =>
      new Promise((done) => {
        hand.clear();
        if (!lift(source, { amount, isQuiet: true }) || !scene.held) return done(false);
        const mine = Object.assign(scene.held, { to: target, done });
        /** Lets the drop fall, unless somebody has taken it by then. */
        const go = (): void => {
          if (scene.held === mine && !scene.fall) letFall(target);
        };
        if (reducesMotion() || !drop.isThere) return go();
        waitAbove(source);
        // As long as the drop needs to stand still for the eye. Whoever takes it in this time has it.
        setTimeout(go, LOOK);
      }),
  };
  return hand;
}

/** The hand that moves the drops, as `createHand` makes it. */
export type Hand = ReturnType<typeof createHand>;
