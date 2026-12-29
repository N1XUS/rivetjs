import { tick } from "../gestures/index.tsx";
import { move, type Flights } from "./flights.ts";
import type { RuleParts } from "./parts.ts";
import type { RuleStep, RuleSteps } from "./types.ts";

/** How long a slot is lit, in milliseconds. */
const LIT = 340;

/** Plays the steps of a try-out on the slots of a sentence. */
export interface TryOut {
  /** Lights the slots one after another. Resolves with the last step, or `undefined` when it was stopped. */
  run(steps: RuleSteps, onStep: (step: RuleStep) => void): Promise<RuleStep | undefined>;
  /** Ends it and takes its marks away. */
  halt(): void;
  /** Ends it and leaves the page alone. */
  drop(): void;
}

/** Shows on the slots what a rule would do, step by step. */
export function createTryOut(parts: RuleParts, flights: Flights): TryOut {
  /** Another number for every run: an old one sees that it is over. */
  let turn = 0;

  /** Takes the marks off all slots. */
  const clear = (): void => {
    for (const slot of parts.slots()) {
      slot.removeAttribute("data-lit");
      slot.removeAttribute("data-stopped");
    }
  };
  /** Marks the slot of a step, with a small hop, or a shake when the rule stops there. */
  const light = (step: RuleStep): void => {
    clear();
    const slot = step.slot === undefined ? undefined : parts.slot(step.slot);
    if (!slot) return;
    const isStop = step.isMet === false;
    slot.setAttribute(isStop ? "data-stopped" : "data-lit", "");
    if (isStop) tick(16);
    if (flights.isStill()) return;
    if (isStop) return flights.shake(slot);
    /** The slot at a share of its hop. */
    const hop = (share: number): Keyframe => ({
      transform: move(0, -3 * Math.sin(Math.min(1, share) * Math.PI)),
    });
    flights.play(slot, hop, { stiffness: 300, damping: 22 });
  };
  /** Ends a run and takes its marks away. */
  const halt = (): void => {
    turn++;
    clear();
  };

  return {
    halt,
    drop() {
      turn++;
    },
    async run(steps, onStep) {
      halt();
      const own = turn;
      let last: RuleStep | undefined;
      /** Shows one step. Resolves with whether the next one may come. */
      const show = async (step: RuleStep): Promise<boolean> => {
        if (own !== turn) return false;
        last = step;
        light(step);
        onStep(step);
        if (step.isMet === false) return false;
        if (step.slot !== undefined) await new Promise((resolve) => setTimeout(resolve, LIT));
        return own === turn;
      };
      const given = await steps;
      if (own !== turn) return undefined;
      if (Symbol.asyncIterator in given) {
        for await (const step of given) if (!(await show(step))) break;
      } else for (const step of given) if (!(await show(step))) break;
      if (own !== turn) return undefined;
      if (last?.isMet !== false) clear();
      return last;
    },
  } satisfies TryOut;
}
