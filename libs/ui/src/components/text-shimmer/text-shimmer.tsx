import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { textShimmerVariants } from "../../../styles/src/components/text-shimmer/index.ts";
// `text-shimmer` is a core token tailwind-merge reads as a utility: any override merges (`UTILITY_CORE_TOKENS`).
import "../../../styles/src/utils/tv-merge.ts";
import { splitLive } from "../../utils/live.tsx";

const BASE = textShimmerVariants().base();

/** Props of a label that shimmers while something is going on. */
interface TextShimmerProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** The label, a short text such as "Thinking". */
  children?: Content;
  /** Added to our class. Colour and size of the text work here: the light takes the colour of the text. */
  class?: string;
  /**
   * Whether the light sweeps, a value or an accessor. `false` shows the text in its full colour.
   *
   * @default true
   */
  isActive?: boolean | (() => boolean);
}

/** A band of light that sweeps over a short label while something is going on. */
const TextShimmerRoot = (props: TextShimmerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isActive"]);
  /** Whether the light sweeps now. */
  const active = (): boolean => {
    const value = local.isActive;
    return (typeof value === "function" ? value() : value) !== false;
  };
  return (
    // Joined, not tailwind-merged: tailwind-merge reads `text-shimmer` as a text colour and drops it next to `text-muted`.
    <span
      class={local.class ? `${BASE} ${local.class}` : BASE}
      data-slot="text-shimmer"
      data-active={() => (active() ? "true" : "false")}
      {...rest}
    >
      {local.children}
    </span>
  );
};

export { TextShimmerRoot };
export type { TextShimmerProps };
