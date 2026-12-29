import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { kanbanVariants } from "../../../styles/src/components/kanban/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { PartProps, StyleProp } from "../../utils/part-props.ts";
import { ScrollShadowRoot } from "../scroll-shadow/scroll-shadow.tsx";
import type { ScrollShadowRootProps } from "../scroll-shadow/scroll-shadow.tsx";

const SLOTS = kanbanVariants();

/** What the parts made of a plain `div` take. */
export type KanbanDivProps = PartProps<"div">;

/** One column of the board: a header with a body below it. */
export const KanbanColumn = (props: PartProps<"section">): JSX.Element => {
  const { class: className, children, ...rest } = props;
  return (
    <section class={composeSlotClassName(SLOTS.column, className)} data-slot="kanban-column" {...rest}>
      {children}
    </section>
  );
};

/** The row above the cards with the name of the column. */
export const KanbanColumnHeader = (props: PartProps<"header">): JSX.Element => {
  const { class: className, children, ...rest } = props;
  return (
    <header
      class={composeSlotClassName(SLOTS.columnHeader, className)}
      data-slot="kanban-column-header"
      {...rest}
    >
      {children}
    </header>
  );
};

/** What the dot or icon of a column takes besides the attributes of a `span`. */
export interface KanbanColumnIndicatorProps extends PartProps<"span"> {
  /** Color of the dot or the icon, any CSS color. */
  color?: string;
}

/** A dot in the color of the column, or your icon in its place. */
export const KanbanColumnIndicator = (props: KanbanColumnIndicatorProps): JSX.Element => {
  const { class: className, children, color, style, ...rest } = props;
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.columnIndicator, className)}
      data-slot="kanban-column-indicator"
      data-icon={children == null ? undefined : ""}
      {...rest}
      style={{
        ...(color ? { "--kanban-column-color": color } : {}),
        ...((style as StyleProp | undefined) ?? {}),
      }}
    >
      {children}
    </span>
  );
};

/** The name of the column, which the keyboard moves also say aloud. */
export const KanbanColumnTitle = (props: PartProps<"h3">): JSX.Element => {
  const { class: className, children, ...rest } = props;
  return (
    <h3 class={composeSlotClassName(SLOTS.columnTitle, className)} data-slot="kanban-column-title" {...rest}>
      {children}
    </h3>
  );
};

/** How many cards the column holds, as you count them. */
export const KanbanColumnCount = (props: PartProps<"span">): JSX.Element => {
  const { class: className, children, ...rest } = props;
  return (
    <span
      class={composeSlotClassName(SLOTS.columnCount, className)}
      data-slot="kanban-column-count"
      {...rest}
    >
      {children}
    </span>
  );
};

/** Buttons at the end of the header, such as a menu. */
export const KanbanColumnActions = (props: KanbanDivProps): JSX.Element => {
  const { class: className, children, ...rest } = props;
  return (
    <div
      class={composeSlotClassName(SLOTS.columnActions, className)}
      data-slot="kanban-column-actions"
      {...rest}
    >
      {children}
    </div>
  );
};

/** The surface below the header that holds the list of cards. */
export const KanbanColumnBody = (props: KanbanDivProps): JSX.Element => {
  const { class: className, children, ...rest } = props;
  return (
    <div class={composeSlotClassName(SLOTS.columnBody, className)} data-slot="kanban-column-body" {...rest}>
      {children}
    </div>
  );
};

/** Scrolls a long column and fades its cards out at the edges. */
export const KanbanScrollShadow = (props: ScrollShadowRootProps): JSX.Element => {
  const { class: className, ...rest } = props;
  return (
    <ScrollShadowRoot
      {...(rest as ScrollShadowRootProps)}
      class={composeSlotClassName(SLOTS.scrollShadow, className as string | undefined) as never}
    />
  );
};
