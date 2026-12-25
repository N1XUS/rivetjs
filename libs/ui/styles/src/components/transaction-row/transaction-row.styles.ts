import "../../../out/transaction-row.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const transactionRowVariants = tv({
  slots: {
    actions: "transaction-row__actions",
    amount: "transaction-row__amount",
    badge: "transaction-row__badge",
    base: "transaction-row",
    description: "transaction-row__description",
    detail: "transaction-row__detail",
    head: "transaction-row__head",
    hidden: "transaction-row__hidden",
    image: "transaction-row__image",
    label: "transaction-row__label",
    list: "transaction-row__list",
    more: "transaction-row__more",
    name: "transaction-row__name",
    picture: "transaction-row__picture",
    ring: "transaction-row__ring",
    surface: "transaction-row__surface",
    thumb: "transaction-row__thumb",
    title: "transaction-row__title",
    value: "transaction-row__value",
  },
});

export type TransactionRowVariants = VariantProps<typeof transactionRowVariants>;
