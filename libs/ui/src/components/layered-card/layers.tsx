import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useLayer } from "./context.ts";

const SLOTS = layeredCardVariants();

/** What an app passes to `LayeredCard.Back`, all of it for the element. */
export type LayeredCardBackProps = PartProps<"div">;

/** The layer that stays. As large as the whole; the lower part is under the card at rest. */
export const LayeredCardBack = (props: LayeredCardBackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="layered-card-back"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.back, local.class)}
      data-layer-back=""
      tabIndex={-1}
    >
      {local.children}
    </div>
  );
};

/** What an app passes to `LayeredCard.Card`, all of it for the element. */
export type LayeredCardCardProps = PartProps<"div">;

/** What scrolls over the layer, with the ring above its edge when it can load. */
export const LayeredCardCard = (props: LayeredCardCardProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const context = useLayer("LayeredCard.Card");
  return (
    <div
      data-slot="layered-card-card"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.card, local.class)}
      data-layer-card=""
    >
      <div class={SLOTS.skin()} data-slot="layered-card-skin" aria-hidden="true" />
      {context.hasRefresh ? (
        <div
          class={SLOTS.indicator()}
          data-slot="layered-card-indicator"
          data-layer-ring=""
          aria-hidden="true"
        >
          {context.indicator() ?? (
            <svg class={SLOTS.ring()} viewBox="0 0 28 28" fill="none">
              <circle cx="14" cy="14" r="11" />
            </svg>
          )}
        </div>
      ) : null}
      {local.children}
    </div>
  );
};
