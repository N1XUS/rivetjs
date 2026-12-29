import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = layeredCardVariants();

/** What an app passes to `LayeredCard.Handle`, all of it for the element. */
export type LayeredCardHandleProps = PartProps<"span">;

/** The bar at the upper edge that says: this can be pulled. */
export const LayeredCardHandle = (props: LayeredCardHandleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <span aria-hidden="true" {...rest} class={composeSlotClassName(SLOTS.handle, local.class)} />;
};

/** What an app passes to `LayeredCard.Label`, all of it for the element. */
export type LayeredCardLabelProps = PartProps<"span">;

/** The words of the title, in the button that opens the card. */
export const LayeredCardLabel = (props: LayeredCardLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span {...rest} class={composeSlotClassName(SLOTS.label, local.class)}>
      {local.children}
    </span>
  );
};

/** What an app passes to `LayeredCard.Arrow`, all of it for the element. */
export type LayeredCardArrowProps = PartProps<"span">;

/** Points up while the card is low, and bends down on its way to full. */
export const LayeredCardArrow = (props: LayeredCardArrowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <span aria-hidden="true" {...rest} class={composeSlotClassName(SLOTS.arrow, local.class)} />;
};
