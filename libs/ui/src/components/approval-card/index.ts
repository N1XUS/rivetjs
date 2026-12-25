// ApprovalCard: permission or questions before an agent goes on.
import {
  ApprovalCardApproveButton,
  ApprovalCardBackButton,
  ApprovalCardBody,
  ApprovalCardContent,
  ApprovalCardDescription,
  ApprovalCardDismissButton,
  ApprovalCardError,
  ApprovalCardFooter,
  ApprovalCardHeader,
  ApprovalCardIcon,
  ApprovalCardNextButton,
  ApprovalCardPreset,
  ApprovalCardQuestions,
  ApprovalCardRejectButton,
  ApprovalCardRequestChangesButton,
  ApprovalCardResult,
  ApprovalCardRoot,
  ApprovalCardTitle,
} from "./approval-card.tsx";
import type {
  ApprovalCardButtonProps,
  ApprovalCardIconProps,
  ApprovalCardPartProps,
  ApprovalCardProps,
  ApprovalCardResultProps,
  ApprovalCardRootProps,
  ApprovalCardTextProps,
} from "./approval-card.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
/** The preset card. `ApprovalCard.Root` is the empty card: compose the parts inside it for an own layout. */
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
});

export type ApprovalCard = {
  Props: ApprovalCardProps;
  RootProps: ApprovalCardRootProps;
  PartProps: ApprovalCardPartProps;
  TextProps: ApprovalCardTextProps;
  IconProps: ApprovalCardIconProps;
  ButtonProps: ApprovalCardButtonProps;
  ResultProps: ApprovalCardResultProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Components
 * -----------------------------------------------------------------------------------------------*/
export {
  ApprovalCardPreset,
  ApprovalCardRoot,
  ApprovalCardBody,
  ApprovalCardHeader,
  ApprovalCardIcon,
  ApprovalCardTitle,
  ApprovalCardDescription,
  ApprovalCardContent,
  ApprovalCardQuestions,
  ApprovalCardError,
  ApprovalCardFooter,
  ApprovalCardApproveButton,
  ApprovalCardRejectButton,
  ApprovalCardRequestChangesButton,
  ApprovalCardBackButton,
  ApprovalCardNextButton,
  ApprovalCardDismissButton,
  ApprovalCardResult,
} from "./approval-card.tsx";
export type {
  ApprovalAction,
  ApprovalAnswer,
  ApprovalAnswers,
  ApprovalCardButtonProps,
  ApprovalCardIconProps,
  ApprovalCardLabels,
  ApprovalCardPartProps,
  ApprovalCardProps,
  ApprovalCardResultProps,
  ApprovalCardRootProps,
  ApprovalCardTextProps,
  ApprovalCardTone,
  ApprovalOption,
  ApprovalQuestion,
  ApprovalSettledStatus,
  ApprovalStatus,
} from "./approval-card.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";

export type { ApprovalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
