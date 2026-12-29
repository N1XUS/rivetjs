import {
  ChainOfThoughtContent,
  ChainOfThoughtRoot,
  ChainOfThoughtStep,
  ChainOfThoughtSteps,
  ChainOfThoughtTrigger,
} from "./chain-of-thought.tsx";
import type {
  ChainOfThoughtContentProps,
  ChainOfThoughtRootProps,
  ChainOfThoughtStepProps,
  ChainOfThoughtStepsProps,
  ChainOfThoughtTriggerProps,
} from "./chain-of-thought.tsx";

/**
 * The steps behind an answer in one line that opens. It plays while the agent works and folds when it is
 * done.
 */
export const ChainOfThought = Object.assign(ChainOfThoughtRoot, {
  Root: ChainOfThoughtRoot,
  Trigger: ChainOfThoughtTrigger,
  Content: ChainOfThoughtContent,
  Steps: ChainOfThoughtSteps,
  Step: ChainOfThoughtStep,
});

/** The props of all parts by name, such as `ChainOfThought["StepProps"]`. */
export type ChainOfThought = {
  Props: ChainOfThoughtRootProps;
  RootProps: ChainOfThoughtRootProps;
  TriggerProps: ChainOfThoughtTriggerProps;
  ContentProps: ChainOfThoughtContentProps;
  StepsProps: ChainOfThoughtStepsProps;
  StepProps: ChainOfThoughtStepProps;
};

export {
  ChainOfThoughtRoot,
  ChainOfThoughtTrigger,
  ChainOfThoughtContent,
  ChainOfThoughtSteps,
  ChainOfThoughtStep,
} from "./chain-of-thought.tsx";
export type {
  ChainOfThoughtRootProps,
  ChainOfThoughtRootProps as ChainOfThoughtProps,
  ChainOfThoughtTriggerProps,
  ChainOfThoughtContentProps,
  ChainOfThoughtStepsProps,
  ChainOfThoughtStepProps,
  ChainOfThoughtStepStatus,
} from "./chain-of-thought.tsx";

export { chainOfThoughtVariants } from "../../../styles/src/components/chain-of-thought/index.ts";

export type { ChainOfThoughtVariants } from "../../../styles/src/components/chain-of-thought/index.ts";
