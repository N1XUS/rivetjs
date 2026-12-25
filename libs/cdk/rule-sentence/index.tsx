// `@rivetjs/cdk/rule-sentence`: an automation as a sentence. Its slots are pickers that open in place, a chosen word flies into the
// sentence and the others make room, and the whole of it can be tried out. Behaviour only; `@rivetjs/ui/rule-sentence` adds the look.
export { attachRuleSentence, focusRuleOptions, type RuleSentenceController, type RuleSentenceOptions, type RuleStep, type RuleSteps } from "./attach.ts";
export { rulePieces, ruleText, type RulePart, type RulePiece, type RuleSlotValue } from "./words.ts";
