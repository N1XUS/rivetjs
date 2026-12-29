import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useLayer } from "./context.ts";

const SLOTS = layeredCardVariants();

/** What an app passes to `LayeredCard.Close`: another icon, a name, attributes of the button. */
export interface LayeredCardCloseProps extends Omit<ElementProps<"button">, "type"> {
  /** The icon in the button. @default a cross */
  children?: Content;
}

/**
 * Brings the card back. Put it in `LayeredCard.Back`; it shows while the layer is in front. In `bar` it lets the full card down: give it
 * an `aria-label` for that.
 */
export const LayeredCardClose = (props: LayeredCardCloseProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const context = useLayer("LayeredCard.Close");
  return (
    <button
      type="button"
      data-slot="layered-card-close"
      aria-label={context.word("show")}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.close, local.class)}
      data-layer-close=""
      onClick={(event) => {
        const isOurs = appFirst(local.onClick, event);
        // The layer below may have a click of its own that brings it to the front.
        event.stopPropagation();
        if (isOurs) context.toggle();
      }}
    >
      {local.children ?? <Icon icon={X} />}
    </button>
  );
};
