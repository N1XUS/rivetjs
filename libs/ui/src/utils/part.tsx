import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "./compose.tsx";
import { splitLive } from "./live.tsx";
import type { PartProps } from "./part-props.ts";

/** The class of one slot, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** Makes a part that is only a `div` with a class of ours: `divPart(SLOTS.header, "kpi-header")`. */
export const divPart =
  (slot: SlotClass, dataSlot: string) =>
  (props: PartProps<"div">): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div class={composeSlotClassName(slot, local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };

/** Makes a part that is only a `span` with a class of ours: `spanPart(SLOTS.title, "widget-title")`. */
export const spanPart =
  (slot: SlotClass, dataSlot: string) =>
  (props: PartProps<"span">): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <span class={composeSlotClassName(slot, local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </span>
    );
  };
