import { computed, signal } from "@rivetjs/reactivity";
import { RuleSentence, type RuleStep } from "@rivetjs/ui/rule-sentence";

import { LAMPS, NEXT, PARTS, RUNS, SLOTS } from "../rule.ts";

export const head = { title: "RuleSentence: Usage" };

// #region demo
export function EveningLight() {
  const values = signal<Record<string, string | null>>({ when: "sunset", condition: null, what: "living", level: "40" });
  const isEnabled = signal(true);
  const slots = computed(() => SLOTS.map((slot) => ({ ...slot, value: values()[slot.id]!, text: undefined })));
  /** Ask your home what the rule would do now. Here: somebody is home, and it is a Thursday. */
  const tryOut = (): RuleStep[] => {
    const { condition, what, level } = values();
    const lamps = LAMPS[what!]!;
    return [
      { slot: "when" },
      ...(condition ? [{ slot: "condition", ...(condition === "away" ? { isMet: false, text: "Stops here: someone is home" } : {}) }] : []),
      { slot: "what" },
      { slot: "level" },
      { text: `Would set ${lamps} ${lamps === 1 ? "lamp" : "lamps"} to ${level} %` },
    ];
  };
  return (
    <RuleSentence
      id="rule"
      class="max-w-sm"
      name="Evening light"
      parts={PARTS}
      slots={slots()}
      onChange={(slot, value) => values.update((all) => ({ ...all, [slot]: value }))}
      isEnabled={isEnabled()}
      onEnabledChange={(next) => isEnabled.set(next)}
      next={NEXT[values()["when"]!]}
      runs={RUNS}
      onTry={tryOut}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <EveningLight />
    </div>
  );
}
