import "../../../out/amount-input.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const amountInputVariants = tv({
  slots: {
    actions: "amount-input__actions",
    aside: "amount-input__aside",
    balance: "amount-input__balance",
    base: "amount-input",
    body: "amount-input__body",
    check: "amount-input__check",
    cut: "amount-input__cut",
    done: "amount-input__done",
    face: "amount-input__face",
    field: "amount-input__field",
    fill: "amount-input__fill",
    fit: "amount-input__fit",
    halo: "amount-input__halo",
    hidden: "amount-input__hidden",
    key: "amount-input__key",
    keyLabel: "amount-input__key-label",
    label: "amount-input__label",
    line: "amount-input__line",
    money: "amount-input__money",
    number: "amount-input__number",
    pad: "amount-input__pad",
    paint: "amount-input__paint",
    reason: "amount-input__reason",
    result: "amount-input__result",
    send: "amount-input__send",
    sendLabel: "amount-input__send-label",
    title: "amount-input__title",
    under: "amount-input__note",
    value: "amount-input__value",
    wait: "amount-input__wait",
  },
});

export type AmountInputVariants = VariantProps<typeof amountInputVariants>;
