import "../../../out/payment-card.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const paymentCardVariants = tv({
  slots: {
    action: "payment-card__action",
    actionIcon: "payment-card__action-icon",
    actionLabel: "payment-card__action-label",
    actions: "payment-card__actions",
    actionText: "payment-card__action-text",
    art: "payment-card__art",
    base: "payment-card",
    body: "payment-card__body",
    content: "payment-card__content",
    detail: "payment-card__detail",
    detailIcon: "payment-card__detail-icon",
    detailName: "payment-card__detail-name",
    detailText: "payment-card__detail-text",
    face: "payment-card__face",
    foot: "payment-card__foot",
    frost: "payment-card__frost",
    hidden: "payment-card__hidden",
    note: "payment-card__note",
    noteText: "payment-card__note-text",
    number: "payment-card__number",
    picture: "payment-card__picture",
    retryIcon: "payment-card__retry-icon",
    row: "payment-card__row",
    scrim: "payment-card__scrim",
    sight: "payment-card__sight",
    small: "payment-card__small",
    stage: "payment-card__stage",
    strip: "payment-card__strip",
    title: "payment-card__title",
  },
});

export type PaymentCardVariants = VariantProps<typeof paymentCardVariants>;
