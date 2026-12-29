import "../../../out/money-pots.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const moneyPotsVariants = tv({
  slots: {
    amount: "money-pots__amount",
    base: "money-pots",
    body: "money-pots__body",
    canvas: "money-pots__canvas",
    carried: "money-pots__carried",
    check: "money-pots__check",
    drop: "money-pots__drop",
    drops: "money-pots__drops",
    goal: "money-pots__goal",
    hidden: "money-pots__hidden",
    hint: "money-pots__hint",
    inside: "money-pots__inside",
    name: "money-pots__name",
    of: "money-pots__of",
    pot: "money-pots__pot",
    pots: "money-pots__pots",
    size: "money-pots__size",
    tank: "money-pots__tank",
    water: "money-pots__water",
    word: "money-pots__word",
  },
});

export type MoneyPotsVariants = VariantProps<typeof moneyPotsVariants>;
