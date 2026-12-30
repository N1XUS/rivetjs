// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SharedCalendarContext } from "./shared-context.ts";

/** Props of the mark under a day. */
export interface SharedCellIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** Something inside of the dot. @default empty */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the mark as the element takes them. */
type IndicatorElementProps = SharedCellIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], "children" | "class">;

/** Makes the dot under the number of a day that has something to it, such as an appointment. */
export const calendarCellIndicator =
  (dataSlot: string) =>
  <E extends keyof JSX.IntrinsicElements = "span">(
    props: SharedCellIndicatorProps<E> & JSX.IntrinsicElements[E],
  ): JSX.Element => {
    const [local, rest] = splitLive(props as IndicatorElementProps, ["class"]);
    const context = useContext(SharedCalendarContext);
    return (
      <dom.span
        aria-hidden="true"
        class={composeSlotClassName(context.slots?.().cellIndicator, local.class)}
        data-slot={dataSlot}
        {...(rest as object)}
      />
    );
  };
