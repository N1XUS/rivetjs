import "../../../out/answer-versions.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const answerVersionsVariants = tv({
  slots: {
    base: "answer-versions",
    again: "answer-versions__again",
    arrow: "answer-versions__arrow",
    bar: "answer-versions__bar",
    content: "answer-versions__content",
    count: "answer-versions__count",
    pager: "answer-versions__pager",
    step: "answer-versions__step",
    turn: "answer-versions__turn",
  },
});

export type AnswerVersionsVariants = VariantProps<typeof answerVersionsVariants>;
