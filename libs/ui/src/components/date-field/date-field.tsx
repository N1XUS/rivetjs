// Ported from HeroUI v3.2.6 packages/react/src/components/date-field/date-field.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { DateField as DateFieldPrimitive } from "@rivetjs/cdk/date-field";
import type {
  DateFieldProps as DateFieldPrimitiveProps,
  DateFieldRenderProps,
} from "@rivetjs/cdk/date-field";
import type { DateValue } from "@rivetjs/cdk/date";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { DateFieldVariants } from "../../../styles/src/components/date-field/index.ts";
import { dateFieldVariants } from "../../../styles/src/components/date-field/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { dateProps } from "../../utils/date-value.ts";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/**
 * The props that hold dates. They go on as text, since a date object cannot be sent with a page from the
 * server.
 */
const DATE_KEYS = ["value", "defaultValue", "minValue", "maxValue", "placeholderValue"] as const;

/** Props of the whole field: which date stands in it, which are allowed, and what happens on a change. */
interface DateFieldRootProps<T extends DateValue = DateValue>
  extends DateFieldPrimitiveProps<T>, DateFieldVariants {}

/**
 * The whole field. Its date is typed part by part: day, month and year each take digits and the up and down
 * keys.
 */
function DateFieldRoot<T extends DateValue = DateValue>(props: DateFieldRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as DateFieldRootProps, [
    "children",
    "class",
    "fullWidth",
    ...DATE_KEYS,
  ]);
  /** The class of the field, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, dateFieldVariants({ fullWidth: local.fullWidth }));
  const cls = hasLiveProp(local, ["class", "fullWidth"])
    ? (values: DateFieldRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <DateFieldPrimitive
      data-slot="date-field"
      {...(rest as object)}
      {...dateProps(local, DATE_KEYS)}
      class={cls as never}
    >
      {local.children as Content}
    </DateFieldPrimitive>
  );
}

export { DateFieldRoot };

export type { DateFieldRootProps };
