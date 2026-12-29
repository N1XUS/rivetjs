// Ported from HeroUI v3.2.6 packages/react/src/components/spinner/spinner.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Icon } from "@rivetjs/kit/icon";
import { LoaderCircle } from "lucide";

import type { SpinnerVariants } from "../../../styles/src/components/spinner/index.ts";
import { spinnerVariants } from "../../../styles/src/components/spinner/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** Props of the turning arc that says something is loading. */
interface SpinnerRootProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The color of the arc. `current` takes the color of the text around it. @default "accent" */
  color?: SpinnerVariants["color"];
  /** How large the arc is, from the height of a small text up. @default "md" */
  size?: SpinnerVariants["size"];
}

/** Props of the spinner that is drawn as a `span`, the default. */
type SpinnerRootSpanProps = SpinnerRootProps & Omit<JSX.IntrinsicElements["span"], keyof SpinnerRootProps>;

/**
 * A turning arc for a wait of unknown length. Screen readers say "Loading" unless you give another
 * `aria-label`.
 */
const SpinnerRoot = <E extends keyof JSX.IntrinsicElements = "span">(
  props: SpinnerRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SpinnerRootSpanProps, ["class", "color", "size"]);

  return (
    <dom.span
      aria-label="Loading"
      data-slot="spinner"
      role="status"
      {...rest}
      class={spinnerVariants({ class: local.class, color: local.color, size: local.size })}
    >
      <Icon icon={LoaderCircle} size="100%" data-slot="spinner-icon" aria-hidden="true" />
    </dom.span>
  );
};

export { SpinnerRoot };

export type { SpinnerRootProps, SpinnerRootSpanProps };
