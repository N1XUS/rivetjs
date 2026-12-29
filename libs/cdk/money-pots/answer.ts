import type { Pot, Scene } from "./scene.ts";
import type { Shelf } from "./shelf.ts";
import type { MoneyPotsOptions } from "./types.ts";

/** Money that has just come into another pot. */
interface Transfer {
  /** The pot it came from. */
  source: Pot;
  /** The pot it is in now. */
  target: Pot;
  /** How much it is, in the smallest unit. */
  amount: number;
  /** Answers the promise of `move`, when that moved it. */
  done?: (isGood: boolean) => void;
}

/** What the answer of the app changes. */
interface AnswerNeeds {
  /** The options of the app, read anew each time. */
  options: MoneyPotsOptions;
  /** All pots, which show that they wait. */
  shelf: Shelf;
  /** What goes on right now. */
  scene: Scene;
  /** Brings the money back, for the eye too. */
  giveBack: (target: Pot, source: Pot, amount: number) => void;
}

/** Hands a move to the app. Both pots wait while it thinks, and when it fails the money goes back. */
export function askApp({ source, target, amount, done }: Transfer, needs: AnswerNeeds): void {
  const { options, shelf, scene, giveBack } = needs;
  const givenBefore = [source.given, target.given];
  const answer = options.onMove?.(source.id, target.id, amount);
  if (!(answer instanceof Promise)) return done?.(true);

  /** Counts one more or one less answer both pots wait for. */
  const wait = (by: 1 | -1): void => {
    for (const pot of [source, target]) pot.element.toggleAttribute("data-waiting", (pot.waiting += by) > 0);
    if (!scene.isGone) shelf.tell();
  };
  wait(1);
  answer.then(
    () => {
      wait(-1);
      done?.(true);
    },
    () => {
      wait(-1);
      done?.(false);
      if (scene.isGone) return;
      options.onEvent?.({ type: "fail", from: source.id, to: target.id, amount });
      // The app has said itself what is in the pots now.
      if (givenBefore[0] !== source.given || givenBefore[1] !== target.given) return;
      // The app may have taken one of the pots away while it was thinking.
      const areBothHere = [source, target].every((pot) => shelf.pots.get(pot.id) === pot);
      if (areBothHere) giveBack(target, source, Math.min(amount, target.amount));
    },
  );
}
