import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { StatusVariants } from "../../../styles/src/components/status/index.ts";
import { statusVariants } from "../../../styles/src/components/status/index.ts";
import { splitLive } from "../../utils/live.tsx";

/**
 * Props of the dot. `color`, `size` and `pulse` choose its look, `aria-label` gives it a name when no text
 * beside it says the same.
 */
interface StatusRootProps
  extends Omit<JSX.IntrinsicElements["span"], "class" | "color" | "children">, StatusVariants {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * A small coloured dot that says how something stands: online, unread, live. Without a name it is hidden
 * from screen readers.
 */
const StatusRoot = (props: StatusRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "color", "pulse", "size"]);
  const labelled = rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;
  return (
    <span
      class={statusVariants({ color: local.color, pulse: local.pulse, size: local.size, class: local.class })}
      data-slot="status"
      role={labelled ? "img" : undefined}
      aria-hidden={labelled ? undefined : "true"}
      {...rest}
    />
  );
};

export { StatusRoot };
export type { StatusRootProps };
