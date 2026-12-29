import {
  ApprovalCardBody,
  ApprovalCardCommand,
  ApprovalCardContent,
  ApprovalCardError,
  ApprovalCardUndoError,
} from "./body.tsx";
import type { ApprovalCardCommandProps, ApprovalCardErrorProps } from "./body.tsx";
import {
  ApprovalCardApproveButton,
  ApprovalCardBackButton,
  ApprovalCardDismissButton,
  ApprovalCardFooter,
  ApprovalCardNextButton,
  ApprovalCardRejectButton,
  ApprovalCardRequestChangesButton,
  ApprovalCardUndoButton,
} from "./buttons.tsx";
import type { ApprovalCardApproveButtonProps, ApprovalCardButtonProps } from "./buttons.tsx";
import {
  ApprovalCardDescription,
  ApprovalCardHeader,
  ApprovalCardHeading,
  ApprovalCardIcon,
  ApprovalCardTitle,
} from "./header.tsx";
import type { ApprovalCardIconProps, ApprovalCardTitleProps } from "./header.tsx";
import { ApprovalCardCustomAnswer, ApprovalCardOption, ApprovalCardOptions } from "./options.tsx";
import type { ApprovalCardOptionProps, ApprovalCardOptionsProps } from "./options.tsx";
import { ApprovalCardPreset } from "./preset.tsx";
import type { ApprovalCardProps } from "./preset.tsx";
import {
  ApprovalCardQuestion,
  ApprovalCardQuestionDescription,
  ApprovalCardQuestionHeader,
  ApprovalCardQuestionStep,
  ApprovalCardQuestionTitle,
  ApprovalCardQuestions,
} from "./questions.tsx";
import type { ApprovalCardQuestionProps, ApprovalCardQuestionsProps } from "./questions.tsx";
import { ApprovalCardResult } from "./result.tsx";
import type { ApprovalCardResultProps } from "./result.tsx";
import { ApprovalCardRoot } from "./root.tsx";
import type { ApprovalCardRootProps } from "./root.tsx";
import type { ApprovalCardPartProps, ApprovalCardTextProps } from "./types.ts";

/** The preset card. `ApprovalCard.Root` is the empty card: compose the parts inside it for your own layout. */
export const ApprovalCard = Object.assign(ApprovalCardPreset, {
  Root: ApprovalCardRoot,
  Body: ApprovalCardBody,
  Header: ApprovalCardHeader,
  Icon: ApprovalCardIcon,
  Title: ApprovalCardTitle,
  Description: ApprovalCardDescription,
  Content: ApprovalCardContent,
  Questions: ApprovalCardQuestions,
  Error: ApprovalCardError,
  Footer: ApprovalCardFooter,
  ApproveButton: ApprovalCardApproveButton,
  RejectButton: ApprovalCardRejectButton,
  RequestChangesButton: ApprovalCardRequestChangesButton,
  BackButton: ApprovalCardBackButton,
  NextButton: ApprovalCardNextButton,
  DismissButton: ApprovalCardDismissButton,
  Result: ApprovalCardResult,
  Heading: ApprovalCardHeading,
  Command: ApprovalCardCommand,
  Question: ApprovalCardQuestion,
  QuestionHeader: ApprovalCardQuestionHeader,
  QuestionTitle: ApprovalCardQuestionTitle,
  QuestionStep: ApprovalCardQuestionStep,
  QuestionDescription: ApprovalCardQuestionDescription,
  Options: ApprovalCardOptions,
  Option: ApprovalCardOption,
  CustomAnswer: ApprovalCardCustomAnswer,
  UndoButton: ApprovalCardUndoButton,
  UndoError: ApprovalCardUndoError,
});

/** The props of the parts by name, such as `ApprovalCard["ResultProps"]`. */
export type ApprovalCard = {
  Props: ApprovalCardProps;
  RootProps: ApprovalCardRootProps;
  PartProps: ApprovalCardPartProps;
  TextProps: ApprovalCardTextProps;
  IconProps: ApprovalCardIconProps;
  ButtonProps: ApprovalCardButtonProps;
  ResultProps: ApprovalCardResultProps;
  TitleProps: ApprovalCardTitleProps;
  CommandProps: ApprovalCardCommandProps;
  QuestionsProps: ApprovalCardQuestionsProps;
  QuestionProps: ApprovalCardQuestionProps;
  OptionsProps: ApprovalCardOptionsProps;
  OptionProps: ApprovalCardOptionProps;
  ErrorProps: ApprovalCardErrorProps;
  ApproveButtonProps: ApprovalCardApproveButtonProps;
};

export { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
export type { ApprovalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
export type {
  ApprovalAction,
  ApprovalAnswer,
  ApprovalAnswers,
  ApprovalOption,
  ApprovalQuestion,
  ApprovalSettledStatus,
  ApprovalStatus,
} from "@rivetjs/cdk/approval";
export * from "./body.tsx";
export * from "./buttons.tsx";
export { useApprovalCard } from "./context.ts";
export * from "./header.tsx";
export type { ApprovalCardLabels } from "./labels.ts";
export * from "./options.tsx";
export * from "./preset.tsx";
export * from "./questions.tsx";
export * from "./result.tsx";
export * from "./root.tsx";
export type {
  ApprovalCardPartProps,
  ApprovalCardTextProps,
  ApprovalCardTone,
  ApprovalCardWords,
} from "./types.ts";
