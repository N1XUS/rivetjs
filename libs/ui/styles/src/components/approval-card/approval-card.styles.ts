import "../run-mark/run-mark.styles.ts";
import "../../../out/approval-card.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const approvalCardVariants = tv({
  slots: {
    action: "approval-card__action",
    backIcon: "approval-card__back-icon",
    base: "approval-card",
    command: "approval-card__command",
    content: "approval-card__content",
    custom: "approval-card__custom",
    description: "approval-card__description",
    dismiss: "approval-card__dismiss",
    error: "approval-card__error",
    errorIcon: "approval-card__error-icon",
    errorText: "approval-card__error-text",
    fold: "approval-card__fold",
    foldInner: "approval-card__fold-inner",
    footer: "approval-card__footer",
    header: "approval-card__header",
    heading: "approval-card__heading",
    icon: "approval-card__icon",
    mark: "approval-card__mark",
    option: "approval-card__option",
    options: "approval-card__options",
    pending: "approval-card__pending",
    picture: "approval-card__picture",
    primaryAction: "approval-card__action approval-card__action--primary",
    questionDescription: "approval-card__question-description",
    questionHeader: "approval-card__question-header",
    questionTitle: "approval-card__question-title",
    questions: "approval-card__questions",
    result: "approval-card__result",
    resultDetail: "approval-card__result-detail",
    resultIcon: "approval-card__result-icon",
    resultLabel: "approval-card__result-label",
    resultText: "approval-card__result-text",
    risk: "approval-card__risk",
    startAction: "approval-card__action approval-card__action--start",
    step: "approval-card__step",
    title: "approval-card__title",
    undo: "approval-card__undo",
  },
});

export type ApprovalCardVariants = VariantProps<typeof approvalCardVariants>;
