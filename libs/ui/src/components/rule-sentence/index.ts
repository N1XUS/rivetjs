import { RuleSentenceRoot } from "./rule-sentence.tsx";
import type { RuleSentenceRootProps } from "./rule-sentence.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const RuleSentence = Object.assign(RuleSentenceRoot, {
  Root: RuleSentenceRoot,
});

export type RuleSentence = {
  Props: RuleSentenceRootProps;
  RootProps: RuleSentenceRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { RuleSentenceRoot } from "./rule-sentence.tsx";
export type { RuleOption, RuleRun, RuleSentenceLabels, RuleSentenceRootProps, RuleSlot, RuleSentenceRootProps as RuleSentenceProps } from "./rule-sentence.tsx";
export type { RulePart, RuleStep, RuleSteps } from "@rivetjs/cdk/rule-sentence";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";

export type { RuleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
