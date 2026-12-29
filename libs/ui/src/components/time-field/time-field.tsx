// Ported from HeroUI v3.2.6 packages/react/src/components/time-field/time-field.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TimeField as TimeFieldPrimitive } from "@rivetjs/cdk/date-field";
import type {
  TimeFieldProps as TimeFieldPrimitiveProps,
  DateFieldRenderProps,
} from "@rivetjs/cdk/date-field";
import type { TimeValue } from "@rivetjs/cdk/state/time-field";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { TimeFieldVariants } from "../../../styles/src/components/time-field/index.ts";
import { timeFieldVariants } from "../../../styles/src/components/time-field/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { dateProps } from "../../utils/date-value.ts";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/**
 * The props that hold times. They go on as text, since a time object cannot be sent with a page from the
 * server.
 */
const DATE_KEYS = ["value", "defaultValue", "minValue", "maxValue", "placeholderValue"] as const;

/** Props of the whole field: which time stands in it, which are allowed, and what happens on a change. */
interface TimeFieldRootProps<T extends TimeValue = TimeValue>
  extends TimeFieldPrimitiveProps<T>, TimeFieldVariants {}

/**
 * The whole field. Its time is typed part by part: hour and minute each take digits and the up and down keys.
 */
function TimeFieldRoot<T extends TimeValue = TimeValue>(props: TimeFieldRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as TimeFieldRootProps, [
    "children",
    "class",
    "fullWidth",
    ...DATE_KEYS,
  ]);
  /** The class of the field, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, timeFieldVariants({ fullWidth: local.fullWidth }));
  const cls = hasLiveProp(local, ["class", "fullWidth"])
    ? (values: DateFieldRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <TimeFieldPrimitive
      data-slot="time-field"
      {...(rest as object)}
      {...dateProps(local, DATE_KEYS)}
      class={cls as never}
    >
      {local.children as Content}
    </TimeFieldPrimitive>
  );
}

export { TimeFieldRoot };

export type { TimeFieldRootProps };
