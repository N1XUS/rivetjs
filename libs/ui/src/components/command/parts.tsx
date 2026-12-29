import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SLOTS } from "./slots.ts";

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
export type CommandPartProps = Omit<JSX.IntrinsicElements["div"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Makes a part that is only a `div` with a class of ours. `shared` lets it travel out of the trigger. */
const divPart =
  (slot: "header" | "footer" | "prefix" | "suffix", dataSlot: string, shared?: string) =>
  (props: CommandPartProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div
        class={composeSlotClassName(SLOTS[slot], local.class)}
        data-slot={dataSlot}
        data-shared={shared}
        {...rest}
      >
        {local.children}
      </div>
    );
  };

/** The row above the search field, such as one with chips that narrow the list. */
export const CommandHeader = divPart("header", "command-header");
/** The row under the list, such as one that says which keys do what. */
export const CommandFooter = divPart("footer", "command-footer");
/**
 * What stands before the search field, usually a magnifier. The palette opens from the same icon in the
 * trigger.
 */
export const CommandInputGroupPrefix = divPart("prefix", "command-input-group-prefix", "search");
/** What stands after the search field, such as a key that closes the palette. */
export const CommandInputGroupSuffix = divPart("suffix", "command-input-group-suffix");
