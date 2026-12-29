import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";
import { Sunset } from "lucide";

import { NEXT, SLOTS } from "../rule.ts";

export const head = { title: "RuleSentence: Custom Header" };

// #region demo
export function CompactRule() {
  const when = signal("sunset");
  const isEnabled = signal(true);
  return (
    <RuleSentence
      id="sunset"
      class="max-w-sm"
      name="Evening light"
      parts={["When ", { slot: "when" }, " switch the living room lamps on"]}
      slots={[{ ...SLOTS[0]!, value: when() }]}
      onChange={(_slot, value) => when.set(value!)}
      isEnabled={isEnabled()}
      onEnabledChange={(next) => isEnabled.set(next)}
      next={NEXT[when()]}
      onTry={() => [{ slot: "when" }, { text: "Would set 2 lamps" }]}
    >
      <RuleSentence.Header>
        <Icon class="size-6 shrink-0 text-muted" icon={Sunset} />
        <div class="min-w-0 flex-1">
          <RuleSentence.Name />
          <RuleSentence.Status />
        </div>
        <RuleSentence.TryButton />
        <RuleSentence.Switch />
      </RuleSentence.Header>
      <RuleSentence.Sentence />
    </RuleSentence>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CompactRule />
    </div>
  );
}
