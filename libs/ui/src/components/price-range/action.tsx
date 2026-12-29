import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { useRange } from "./context.ts";
import type { PriceRangeState } from "./context.ts";
import type { SpanProps } from "./props.ts";

const SLOTS = priceRangeVariants();

/** Props of the button that shows the products. */
export interface PriceRangeActionProps extends Omit<ButtonRootProps, "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Words of yours, or a function that gets the number of products. @default Count */
  children?: Content | ((state: Pick<PriceRangeState, "count" | "isEmpty">) => Content);
}

/** Without a product in the range a press opens it as far as the nearest one, and `onPress` is not called. */
export const PriceRangeAction = (props: PriceRangeActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const { controller, range } = useRange("PriceRange.Action");
  return (
    <ButtonRoot
      fullWidth
      size="lg"
      data-slot="price-range-action"
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      onPress={(event) => {
        const attached = controller();
        if (attached && !attached.count) attached.nearest();
        else local.onPress?.(event);
      }}
    >
      {local.children === undefined ? (
        <PriceRangeCount />
      ) : (
        renderChildren(local.children, { count: range.count, isEmpty: range.isEmpty })
      )}
    </ButtonRoot>
  );
};

/** `labels.show` or `labels.empty`. The words are written by the range: it takes no children. */
export interface PriceRangeCountProps extends SpanProps {}

/** Says how many products there are, anywhere in `PriceRange`. */
export const PriceRangeCount = (props: PriceRangeCountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { label, range } = useRange("PriceRange.Count");
  return (
    <span {...rest} ref={local.ref} class={local.class} data-price-show="">
      {untrack(() => (range.count() ? label("show")(range.count()) : label("empty")))}
    </span>
  );
};
