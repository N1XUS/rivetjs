import "../run-mark/run-mark.styles.ts";
import "../../../out/run-mark.css";
import "../../../out/diff-review.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const diffReviewVariants = tv({
  slots: {
    action: "diff-review__action",
    actions: "diff-review__actions",
    base: "diff-review",
    code: "diff-review__code",
    content: "diff-review__content",
    count: "diff-review__count",
    end: "diff-review__end",
    file: "diff-review__file",
    fileIcon: "diff-review__file-icon",
    fold: "diff-review__fold",
    foldIcon: "diff-review__fold-icon",
    gutter: "diff-review__gutter",
    header: "diff-review__header",
    line: "diff-review__line",
    mark: "diff-review__mark",
    row: "diff-review__row",
    spoken: "diff-review__spoken",
  },
});

export type DiffReviewVariants = VariantProps<typeof diffReviewVariants>;
