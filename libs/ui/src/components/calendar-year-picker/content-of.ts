import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

/** The content an app gave a part: as it is, or what its function makes of `values`. Slots of the compiler are functions too. */
export const contentOf = <Values>(
  children: Content | ((values: Values) => Content),
  values: Values,
): Content =>
  typeof children === "function" && !isSlot(children)
    ? (children as (values: Values) => Content)(values)
    : (children as Content);
