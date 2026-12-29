import { Menu as MenuPrimitive } from "@rivetjs/cdk/menu";
import type { MenuProps as MenuPrimitiveProps } from "@rivetjs/cdk/menu";
import { attachRowMark } from "@rivetjs/cdk/row-mark";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { moveRows } from "../../utils/list-motion.ts";
import { splitLive } from "../../utils/live.tsx";
import { DropdownItem, DropdownSection } from "../dropdown/dropdown.tsx";
import type { DropdownItemProps, DropdownSectionProps } from "../dropdown/dropdown.tsx";
import { HeaderRoot } from "../header/header.tsx";
import { SeparatorRoot } from "../separator/separator.tsx";
import type { SeparatorRootProps } from "../separator/separator.tsx";
import { CommandMotionContext } from "./context.ts";
import { SLOTS } from "./slots.ts";

// @rivet-class-resolvers SLOTS

/** Props of the list of rows, those of the cdk `Menu`. */
export interface CommandListProps<T extends object = object> extends Omit<MenuPrimitiveProps<T>, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * The rows that match what is typed. Without a match it says "No results", or what `renderEmptyState`
 * returns.
 */
export function CommandList<T extends object = object>(props: CommandListProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as CommandListProps<object>, ["class", "renderEmptyState"]);
  const empty = local.renderEmptyState;
  const isAnimated = useContext(CommandMotionContext).isAnimated !== false;
  const move = isAnimated ? moveRows('[data-slot="command-dialog"]', () => true) : undefined;
  return (
    <MenuPrimitive
      aria-label="Commands"
      beforeRowsChange={
        // On its way the palette is held at one height: it takes the new one when it has arrived.
        move && ((change) => void (change.rows.closest("[data-entering], [data-exiting]") || move(change)))
      }
      data-list-motion={isAnimated ? "" : undefined}
      data-slot="command-list"
      rowMark={isAnimated ? attachRowMark : undefined}
      {...(rest as MenuPrimitiveProps<object>)}
      class={composeSlotClassName(SLOTS.list, local.class)}
      renderEmptyState={() => <div class={SLOTS.empty()}>{empty ? empty() : "No results"}</div>}
    />
  );
}

/** Props of one row, those of `Dropdown.Item`. `textValue` can hold more words to find it by. */
export type CommandItemProps = DropdownItemProps;

/** One thing the palette can do. `onAction` runs it, by a press or with Enter. */
export const CommandItem = (props: CommandItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <DropdownItem
      data-slot="command-item"
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class as string | undefined) as never}
    />
  );
};

/** Props of rows that belong together, those of `Dropdown.Section`. */
export interface CommandGroupProps extends DropdownSectionProps {
  /** The name above the rows of this group. Without it there is none. */
  heading?: Content;
}

/** Rows that belong together, under a name. */
export const CommandGroup = (props: CommandGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "heading"]);
  const heading = local.heading;
  return (
    <DropdownSection
      data-slot="command-group"
      {...rest}
      class={composeSlotClassName(SLOTS.group, local.class as string | undefined) as never}
    >
      {heading !== undefined && <HeaderRoot class={SLOTS.groupHeading()}>{heading}</HeaderRoot>}
      {local.children}
    </DropdownSection>
  );
};

/** Props of the line between groups, those of `Separator`. */
export type CommandSeparatorProps = SeparatorRootProps;

/** A thin line between two groups of rows. */
export const CommandSeparator = (props: CommandSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <SeparatorRoot
      {...rest}
      class={composeSlotClassName(SLOTS.separator, local.class as string | undefined)}
    />
  );
};
