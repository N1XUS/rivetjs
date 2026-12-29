import "../../../out/promo-code.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const promoCodeVariants = tv({
  slots: {
    base: "promo-code",
    amount: "promo-code__amount",
    apply: "promo-code__apply",
    arrow: "promo-code__arrow",
    circle: "promo-code__circle",
    end: "promo-code__end",
    field: "promo-code__field",
    icon: "promo-code__icon",
    input: "promo-code__input",
    invite: "promo-code__invite",
    label: "promo-code__label",
    line: "promo-code__line",
    note: "promo-code__note",
    offer: "promo-code__offer",
    old: "promo-code__old",
    pill: "promo-code__pill",
    remove: "promo-code__remove",
    skin: "promo-code__skin",
    status: "promo-code__status",
    summary: "promo-code__summary",
    tag: "promo-code__tag",
    text: "promo-code__text",
    tick: "promo-code__tick",
    word: "promo-code__word",
  },
});

export type PromoCodeVariants = VariantProps<typeof promoCodeVariants>;
