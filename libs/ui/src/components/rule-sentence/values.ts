import { rulePieces, ruleText } from "@rivetjs/cdk/rule-sentence";
import type { RulePiece } from "@rivetjs/cdk/rule-sentence";
import { computed, untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { AskedChange } from "./context.ts";
import type { OwnProps, RuleSlot } from "./root-props.ts";

/** What the rule says, and what was asked of it. Everything that is read is tracked. */
export interface RuleValues {
  /** A slot as the app gave it. */
  slotOf: (id: string) => RuleSlot | undefined;
  /** What a slot is asked to be, else what it is. */
  valueOf: (id: string) => string | null;
  /** The same in the words of the sentence. */
  textOf: (id: string) => string | null;
  /** The words and slots of the sentence. */
  pieces: () => RulePiece[];
  /** All of it, as it is read out. */
  sentence: () => string;
  /** Asks for another value, unless it is that already. */
  change: (id: string, value: string | null) => void;
  /** What was asked for and is not saved yet. */
  asked: () => AskedChange | undefined;
  /** The last change was not saved. */
  isUnanswered: () => boolean;
  /** Whether the rule is switched on, or asked to be. */
  isEnabled: () => boolean;
  /** Asks for the rule to be on or off. */
  askEnabled: (isEnabled: boolean) => void;
}

/** Joins the slots of the app with changes that wait for an answer. */
export function createRuleValues(props: OwnProps): RuleValues {
  const saved = createAnswer<AskedChange>();
  const enabled = createAnswer<boolean>();

  /** A slot as the app gave it. */
  const slotOf = (id: string): RuleSlot | undefined => props.slots.find((slot) => slot.id === id);
  /** What a slot is asked to be, else what it is. */
  const valueIn = (slot: RuleSlot): string | null => {
    const asked = saved.asked();
    return asked?.slot === slot.id ? asked.value : slot.value;
  };
  /** The value of a slot in the words of the sentence. */
  const textOf = (id: string): string | null => {
    const slot = slotOf(id);
    const value = slot ? valueIn(slot) : null;
    if (!slot || value === null) return null;
    const words = slot.options?.find((option) => option.value === value)?.text ?? value;
    return value === slot.value ? (slot.text ?? words) : words;
  };

  return {
    slotOf,
    valueOf(id) {
      const slot = slotOf(id);
      return slot ? valueIn(slot) : null;
    },
    textOf,
    pieces: computed((): RulePiece[] => rulePieces(props.parts, textOf)),
    sentence: () => ruleText(props.parts, textOf),
    change(id, value) {
      untrack(() => {
        const slot = slotOf(id);
        if (slot && value !== valueIn(slot)) saved.wait({ slot: id, value }, props.onChange?.(id, value));
      });
    },
    asked: saved.asked,
    isUnanswered: saved.isUnanswered,
    isEnabled: () => enabled.asked() ?? props.isEnabled ?? true,
    askEnabled: (next) => enabled.wait(next, props.onEnabledChange?.(next)),
  } satisfies RuleValues;
}
