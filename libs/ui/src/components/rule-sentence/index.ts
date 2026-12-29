import { RuleSentenceFooter, RuleSentenceStatus, RuleSentenceTryButton } from "./footer.tsx";
import type {
  RuleSentenceFooterProps,
  RuleSentenceStatusProps,
  RuleSentenceTryButtonProps,
} from "./footer.tsx";
import { RuleSentenceHeader, RuleSentenceName, RuleSentenceSwitch } from "./header.tsx";
import type { RuleSentenceHeaderProps, RuleSentenceNameProps, RuleSentenceSwitchProps } from "./header.tsx";
import { RuleSentenceOption, RuleSentenceOptions } from "./options.tsx";
import type { RuleSentenceOptionProps, RuleSentenceOptionsProps } from "./options.tsx";
import type { RuleSentenceRootProps } from "./root-props.ts";
import { RuleSentenceRoot } from "./root.tsx";
import { RuleSentenceRun, RuleSentenceRuns } from "./runs.tsx";
import type { RuleSentenceRunProps, RuleSentenceRunsProps } from "./runs.tsx";
import { RuleSentenceSentence } from "./sentence.tsx";
import type { RuleSentenceSentenceProps } from "./sentence.tsx";

/** An automation one can read: a sentence whose colored words are pickers, and that can be tried out. */
export const RuleSentence = Object.assign(RuleSentenceRoot, {
  Root: RuleSentenceRoot,
  Header: RuleSentenceHeader,
  Name: RuleSentenceName,
  Switch: RuleSentenceSwitch,
  Sentence: RuleSentenceSentence,
  Runs: RuleSentenceRuns,
  Run: RuleSentenceRun,
  Options: RuleSentenceOptions,
  Option: RuleSentenceOption,
  Footer: RuleSentenceFooter,
  Status: RuleSentenceStatus,
  TryButton: RuleSentenceTryButton,
});

/** The props of all parts by name, such as `RuleSentence["RootProps"]`. */
export type RuleSentence = {
  Props: RuleSentenceRootProps;
  RootProps: RuleSentenceRootProps;
  HeaderProps: RuleSentenceHeaderProps;
  NameProps: RuleSentenceNameProps;
  SwitchProps: RuleSentenceSwitchProps;
  SentenceProps: RuleSentenceSentenceProps;
  RunsProps: RuleSentenceRunsProps;
  RunProps: RuleSentenceRunProps;
  OptionsProps: RuleSentenceOptionsProps;
  OptionProps: RuleSentenceOptionProps;
  FooterProps: RuleSentenceFooterProps;
  StatusProps: RuleSentenceStatusProps;
  TryButtonProps: RuleSentenceTryButtonProps;
};

export { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
export type { RuleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
export type { RulePart, RuleStep, RuleSteps } from "@rivetjs/cdk/rule-sentence";
export { useRuleSentence } from "./context.ts";
export type { RuleSentencePartState, RuleSentenceState } from "./context.ts";
export type { RuleSentenceLabels } from "./labels.ts";
export type { RuleChoice, RuleOptionState } from "./options.tsx";
export type {
  RuleControlState,
  RuleOption,
  RuleRun,
  RuleSentenceRootProps as RuleSentenceProps,
  RuleSlot,
} from "./root-props.ts";
export type { RuleRunState } from "./runs.tsx";
export {
  RuleSentenceFooter,
  RuleSentenceHeader,
  RuleSentenceName,
  RuleSentenceOption,
  RuleSentenceOptions,
  RuleSentenceRoot,
  RuleSentenceRun,
  RuleSentenceRuns,
  RuleSentenceSentence,
  RuleSentenceStatus,
  RuleSentenceSwitch,
  RuleSentenceTryButton,
};
export type {
  RuleSentenceFooterProps,
  RuleSentenceHeaderProps,
  RuleSentenceNameProps,
  RuleSentenceOptionProps,
  RuleSentenceOptionsProps,
  RuleSentenceRootProps,
  RuleSentenceRunProps,
  RuleSentenceRunsProps,
  RuleSentenceSentenceProps,
  RuleSentenceStatusProps,
  RuleSentenceSwitchProps,
  RuleSentenceTryButtonProps,
};
