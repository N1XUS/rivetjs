import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = promptInputVariants();

/** The slots of plain boxes, which only hold what the app puts in. */
type PlainSlot =
  | "shell"
  | "content"
  | "toolbar"
  | "toolbarStart"
  | "toolbarEnd"
  | "queueItemBody"
  | "queueItemContent"
  | "queueItemDescription"
  | "queueItemAttachments"
  | "queueItemActions";

/** Creates a part that is a plain box with a class and a `data-slot`. */
export const plainPart = (slot: PlainSlot, dataSlot: string) =>
  function PromptInputPart(props: PartProps<"div">): JSX.Element {
    const [local, rest] = splitLive(props, ["class", "children"]);
    return (
      <div class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };
