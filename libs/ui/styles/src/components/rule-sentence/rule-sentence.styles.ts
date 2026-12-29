import "../../../out/rule-sentence.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const ruleSentenceVariants = tv({
  slots: {
    base: "rule-sentence",
    control: "rule-sentence__control",
    foot: "rule-sentence__foot",
    head: "rule-sentence__head",
    icons: "rule-sentence__icons",
    layer: "rule-sentence__layer",
    name: "rule-sentence__name",
    option: "rule-sentence__option",
    options: "rule-sentence__options",
    place: "rule-sentence__place",
    plate: "rule-sentence__plate",
    run: "rule-sentence__run",
    runs: "rule-sentence__runs",
    runText: "rule-sentence__run-text",
    runWhen: "rule-sentence__run-when",
    slot: "rule-sentence__slot",
    stage: "rule-sentence__stage",
    status: "rule-sentence__status",
    text: "rule-sentence__text",
    tryOut: "rule-sentence__try",
    value: "rule-sentence__value",
    whole: "rule-sentence__whole",
    word: "rule-sentence__word",
  },
});

export type RuleSentenceVariants = VariantProps<typeof ruleSentenceVariants>;
