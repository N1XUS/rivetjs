import { moveFocus } from "@rivetjs/cdk/gestures";
import { attachRuleSentence } from "@rivetjs/cdk/rule-sentence";
import type { RuleSentenceController } from "@rivetjs/cdk/rule-sentence";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

/** What the behaviour of a rule needs from its root. */
interface BehaviorSource {
  /** The element of the rule, once it is on the page. */
  root: () => HTMLElement | undefined;
  /** The slot that should be open, `null` for none. */
  wanted: Signal<string | null>;
  /** Asks for another value of a slot. */
  change: (slot: string, value: string | null) => void;
}

/** The cdk on a rule, attached with the first touch or change. */
export interface RuleBehavior {
  /** Gives the controller, and attaches it the first time. */
  attach: () => RuleSentenceController | undefined;
  /** Gives the controller of a rule that somebody has used already. */
  current: () => RuleSentenceController | undefined;
  /** Closes a slot. The keys go on at it, once it is on the page as it is now. */
  close: (slot: string) => void;
  /** Lets go of the rule, if it was ever attached. */
  destroy: () => void;
}

/** Joins the sentence on the page with the state of the rule. */
export function createRuleBehavior({ root, wanted, change }: BehaviorSource): RuleBehavior {
  let rule: RuleSentenceController | undefined;

  /** Closes a slot. The new words need a moment to be on the page. */
  const close = (id: string): void => {
    wanted.set(null);
    setTimeout(() => {
      const slots = [...(untrack(root)?.querySelectorAll<HTMLElement>("[data-rule-slot]") ?? [])];
      const slot = slots.find((each) => each.getAttribute("data-rule-slot") === id);
      if (slot) moveFocus(slot);
    });
  };
  /** Puts the behaviour on an element. */
  const attachTo = (element: HTMLElement): RuleSentenceController =>
    attachRuleSentence(element, {
      onChoose(id, option) {
        change(id, option.getAttribute("data-value"));
        close(id);
      },
      onClose: () => wanted.set(null),
    });

  return {
    attach: () =>
      untrack(() => {
        const element = root();
        return element ? (rule ??= attachTo(element)) : undefined;
      }),
    current: () => rule,
    close,
    destroy: () => rule?.destroy(),
  } satisfies RuleBehavior;
}
