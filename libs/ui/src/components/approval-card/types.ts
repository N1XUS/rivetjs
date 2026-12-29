import type { ApprovalSettledStatus } from "@rivetjs/cdk/approval";

import type { PartProps } from "../../utils/part-props.ts";

/** How serious the question is; `"danger"` is for something that cannot be undone. */
export type ApprovalCardTone = "default" | "danger";

/** Words of the settled card. The function gets the answer and what `ApproveButton` named with `detail`. */
export type ApprovalCardWords = string | ((status: ApprovalSettledStatus, detail: unknown) => string);

/** The attributes of a `div`, for the parts that are boxes. */
export type ApprovalCardPartProps = Omit<PartProps<"div">, "title">;

/** The attributes of a paragraph, for the parts that are lines of text. */
export type ApprovalCardTextProps = PartProps<"p">;

/** Props of a part that takes a class and nothing else. */
export type ClassProps = Pick<PartProps<"div">, "class">;
