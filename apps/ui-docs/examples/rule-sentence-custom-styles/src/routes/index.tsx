import { signal } from "@rivetjs/reactivity";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";

export const head = { title: "RuleSentence: Custom Styles" };

// #region demo
const LEVELS = ["low", "half", "bright"].map((value) => ({ value, text: value }));

export function StyledRule() {
  const level = signal("low");
  return (
    <RuleSentence
      id="styled"
      class="max-w-sm [--rule-sentence-ink:var(--warning-soft-foreground)] [--rule-sentence-size:17px] [--rule-sentence-slot:var(--warning-soft)]"
      name="Path light"
      parts={["When somebody walks by, make the path ", { slot: "level" }]}
      slots={[{ id: "level", label: "Brightness", value: level(), options: LEVELS }]}
      onChange={(_slot, value) => level.set(value!)}
      next="Runs after sunset"
      onTry={() => [{ slot: "level" }, { text: "Would set 4 lamps" }]}
    >
      <RuleSentence.Header>
        <RuleSentence.Name class="text-xs tracking-widest text-muted uppercase" />
      </RuleSentence.Header>
      <RuleSentence.Sentence class="font-serif">
        <RuleSentence.Options>{(option) => <RuleSentence.Option option={option()} class="rounded-md" />}</RuleSentence.Options>
      </RuleSentence.Sentence>
      <RuleSentence.Footer>
        <RuleSentence.Status />
        <RuleSentence.TryButton class="bg-warning text-warning-foreground" />
      </RuleSentence.Footer>
    </RuleSentence>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <StyledRule />
    </div>
  );
}
