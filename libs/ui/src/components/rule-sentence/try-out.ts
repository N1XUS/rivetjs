import type { RuleSentenceController } from "@rivetjs/cdk/rule-sentence";
import { signal, untrack } from "@rivetjs/reactivity";

import type { RuleBehavior } from "./behavior.ts";
import type { RuleLabel } from "./labels.ts";
import type { OwnProps } from "./root-props.ts";

/** What a try-out says below the sentence. */
interface Said {
  /** The words, from the app or ours. */
  text: string;
  /** Whether it is bad news. */
  isBad?: boolean;
}

/** Trying the rule out. No device is touched: what it finds is the answer of the app. */
export interface RuleTryOut {
  /** What the last one said, until something else happens. */
  said: () => Said | null;
  /** Whether one is going on. */
  isTrying: () => boolean;
  /** Starts one. Another one that still goes on is stopped. */
  run: () => void;
  /** Ends it and takes its words away. */
  halt: () => void;
}

/** What a try-out needs from the root. */
interface TryOutSource {
  /** The cdk, which lights the slots. */
  behavior: RuleBehavior;
  /** Closes the open slot: the sentence is read now. */
  closeSlot: () => void;
  /** One of the words: from the app, or ours. */
  label: RuleLabel;
}

/** Runs the steps of the app over the sentence and says what they say. */
export function createRuleTryOut(props: OwnProps, source: TryOutSource): RuleTryOut {
  const { behavior, closeSlot, label } = source;
  const said = signal<Said | null>(null);
  const isTrying = signal(false);

  /** Ends a try-out and takes its words away. */
  const halt = (): void => {
    behavior.current()?.halt();
    isTrying.set(false);
    said.set(null);
  };
  /** Plays the steps and waits for the last one. */
  const play = async (rule: RuleSentenceController, steps: Parameters<typeof rule.tryOut>[0]) => {
    try {
      const last = await rule.tryOut(steps, ({ isMet, text }) => {
        if (text !== undefined) said.set({ text, isBad: isMet === false });
      });
      // Stopped: somebody else has said something since.
      if (last) isTrying.set(false);
    } catch {
      rule.halt();
      isTrying.set(false);
      said.set({ text: untrack(() => label("untried")), isBad: true });
    }
  };

  return {
    said,
    isTrying,
    halt,
    run() {
      halt();
      closeSlot();
      const steps = props.onTry?.();
      const rule = behavior.attach();
      if (!steps || !rule) return;
      isTrying.set(true);
      said.set({ text: label("trying") });
      void play(rule, steps);
    },
  } satisfies RuleTryOut;
}
