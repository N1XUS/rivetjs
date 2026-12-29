import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronRight } from "lucide";

import { chipVariants } from "../../../styles/src/components/chip/index.ts";
import type { ChipVariants } from "../../../styles/src/components/chip/index.ts";
import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useLayoutContext } from "../app-layout/context.ts";
import { expandedWord, toggleItem, useItem } from "./item-context.ts";

const SLOTS = sidebarVariants();

/** Props of the arrow in a row. The children replace our icon. */
export type SidebarMenuIndicatorProps = PartProps<"span">;

/** The arrow at the end of `Sidebar.MenuTrigger`, which turns when the pages unfold. */
export const SidebarMenuIndicator = (props: SidebarMenuIndicatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span
      aria-hidden="true"
      data-slot="sidebar-menu-indicator"
      {...rest}
      data-shell-fade="ends"
      class={composeSlotClassName(SLOTS.menuIndicator, local.class)}
    >
      {local.children ?? <Icon icon={ChevronRight} size={16} />}
    </span>
  );
};

/** Props of the arrow beside a row that is a page itself. */
export type SidebarMenuExpandProps = PartProps<"button">;

/** A button of its own beside a row that is a page and has pages: the row leads there, this unfolds them. */
export const SidebarMenuExpand = (props: SidebarMenuExpandProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const layout = useLayoutContext("Sidebar.MenuExpand");
  const item = useItem("Sidebar.MenuExpand");
  return (
    <button
      type="button"
      data-slot="sidebar-menu-expand"
      aria-label={layout.label("expand")}
      {...rest}
      disabled={item.isDisabled()}
      data-shell-fade="ends"
      aria-expanded={expandedWord(item, layout)}
      class={composeSlotClassName(SLOTS.menuExpand, local.class)}
      onClick={(event) => toggleItem(item, layout, event.currentTarget)}
    >
      {local.children ?? <Icon icon={ChevronRight} size={16} />}
    </button>
  );
};

/** Props of the number at the end of a row. */
export interface SidebarMenuBadgeProps extends PartProps<"span"> {
  /** Colour of the number: calm, or of something that went wrong. @default "accent" */
  color?: "accent" | "danger" | "default";
}

/** A number at the end of a row. In a menu of icons a dot at the icon stands for it. */
export const SidebarMenuBadge = (props: SidebarMenuBadgeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color"]);
  return (
    <span
      data-slot="sidebar-menu-badge"
      {...rest}
      data-color={local.color ?? "accent"}
      data-shell-follow="y"
      class={composeSlotClassName(SLOTS.menuBadge, local.class)}
    >
      <i aria-hidden="true" data-shell-fade="count" class={SLOTS.menuBadgeDot()} />
      <span data-shell-fade="ends" class={SLOTS.menuBadgeCount()}>
        {local.children}
      </span>
    </span>
  );
};

/** Props of a word in a coloured pill at the end of a row. */
export interface SidebarMenuChipProps extends PartProps<"span"> {
  /** Colour of the pill, from our chips. @default "accent" */
  color?: NonNullable<ChipVariants["color"]>;
  /** How strong the colour is. @default "soft" */
  variant?: NonNullable<ChipVariants["variant"]>;
}

/** A word in a coloured pill at the end of a row, such as "New". */
export const SidebarMenuChip = (props: SidebarMenuChipProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "color", "variant"]);
  /** The classes of our chip with the place in the row added. */
  const chip = (): string =>
    chipVariants({ color: local.color ?? "accent", size: "sm", variant: local.variant ?? "soft" }).base();
  return (
    <span
      data-slot="sidebar-menu-chip"
      {...rest}
      data-shell-fade="ends"
      class={`${chip()} ${composeSlotClassName(SLOTS.menuChip, local.class)}`}
    />
  );
};

/** Props of a small button at the end of a row. */
export interface SidebarMenuActionProps extends PartProps<"button"> {
  /** Shows it only under the pointer, with the keyboard, and on touch screens. @default false */
  showOnHover?: boolean;
}

/** A small button at the end of a row, beside the link and never in it. */
export const SidebarMenuAction = (props: SidebarMenuActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "showOnHover"]);
  return (
    <button
      type="button"
      data-slot="sidebar-menu-action"
      {...rest}
      data-shell-fade={local.showOnHover ? "hover" : "ends"}
      data-on-hover={local.showOnHover ? "" : undefined}
      class={composeSlotClassName(SLOTS.menuAction, local.class)}
    />
  );
};

/** Several small buttons at the end of one row. */
export const SidebarMenuActions = (props: PartProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      role="group"
      data-slot="sidebar-menu-actions"
      {...rest}
      class={composeSlotClassName(SLOTS.menuActions, local.class)}
    />
  );
};

/** Props of a row that is still loading. */
export interface SidebarMenuSkeletonProps extends ElementProps<"div"> {
  /** Keeps a place for the icon too. @default false */
  showIcon?: boolean;
  /** Length of the bar in place of the words, as a CSS length. @default "64%" */
  width?: string;
}

/** The place of a row that is still loading. */
export const SidebarMenuSkeleton = (props: SidebarMenuSkeletonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "showIcon", "width"]);
  return (
    <div
      aria-hidden="true"
      data-slot="sidebar-menu-skeleton"
      {...rest}
      class={composeSlotClassName(SLOTS.menuSkeleton, local.class)}
    >
      {local.showIcon ? <i class={SLOTS.menuSkeletonIcon()} /> : null}
      <i data-shell-fade="words" class={SLOTS.menuSkeletonText()} style={{ width: local.width ?? "64%" }} />
    </div>
  );
};
