import type { PartProps } from "../../utils/part-props.ts";

/** The attributes of a `div`. `onChange` is left out, because the root has one of its own. */
export type DivProps = Omit<PartProps<"div">, "onChange">;

/** The attributes of a `span`, for the small pieces of a side. */
export type SpanProps = PartProps<"span">;

/** The attributes of a `button`, for the turn and the picks. */
export type ButtonProps = PartProps<"button">;
