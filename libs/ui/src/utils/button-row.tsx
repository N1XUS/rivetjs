// What `ButtonGroup` and `ToggleButtonGroup` have in common: the direction, what the buttons hear of the group, and the line between two of them, which `Segment` draws too.
import { slottedContext } from "@rivetjs/cdk/slots";
import { ToggleButtonGroupContext } from "@rivetjs/cdk/toggle-button-group";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "./compose.tsx";
import type { DOMRenderProps } from "./dom.tsx";
import { dom } from "./dom.tsx";
import { splitLive } from "./live.tsx";

/** Whether the buttons stand side by side or one under the other. */
export type Orientation = "horizontal" | "vertical";

/** Gives the direction of a row: its own, else the one a part around it asks for, else side by side. */
export function rowOrientation(local: { orientation?: Orientation }): () => Orientation {
  const around = slottedContext(ToggleButtonGroupContext) as { orientation?: Orientation } | null | undefined;
  return () => local.orientation ?? around?.orientation ?? "horizontal";
}

/** Props of our own for the line between two buttons. */
export interface RowSeparatorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  /** As a rule nothing: the separator is a line drawn by styles. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the line, together with everything a `span` takes. */
export type RowSeparatorSpanProps = RowSeparatorProps & Omit<JSX.IntrinsicElements["span"], keyof RowSeparatorProps>;

/** The classes of a row, as far as the line needs them. `undefined` outside of a row. */
type SeparatorSlots = { separator: (args?: { class?: string }) => string } | undefined;

/**
 * Makes the thin line between two buttons. `slotsOf` reads the context itself, so the build can still see who
 * reads it: `rowSeparator(() => slotsOf(useContext(ButtonGroupContext)), "button-group-separator")`.
 */
export const rowSeparator =
  (slotsOf: () => SeparatorSlots, dataSlot: string) =>
  <E extends keyof JSX.IntrinsicElements = "span">(props: RowSeparatorProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
    const [local, rest] = splitLive(props as RowSeparatorSpanProps, ["class"]);

    return <dom.span aria-hidden="true" class={composeSlotClassName(slotsOf()?.separator, local.class)} data-slot={dataSlot} {...rest} />;
  };
