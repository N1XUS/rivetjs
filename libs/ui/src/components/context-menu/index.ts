import {
  DropdownItem,
  DropdownItemIndicator,
  DropdownSection,
  DropdownSubmenuIndicator,
  DropdownSubmenuTrigger,
} from "../dropdown/dropdown.tsx";
import type {
  DropdownItemIndicatorProps,
  DropdownItemProps,
  DropdownSectionProps,
  DropdownSubmenuIndicatorProps,
  DropdownSubmenuTriggerProps,
} from "../dropdown/dropdown.tsx";
import {
  ContextMenuMenu,
  ContextMenuPopover,
  ContextMenuRoot,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "./context-menu.tsx";
import type {
  ContextMenuMenuProps,
  ContextMenuPopoverProps,
  ContextMenuRootProps,
  ContextMenuSeparatorProps,
  ContextMenuTriggerProps,
} from "./context-menu.tsx";

/** A menu of actions or choices that opens at the pointer on a right click or a long press. */
export const ContextMenu = Object.assign(ContextMenuRoot, {
  Root: ContextMenuRoot,
  Trigger: ContextMenuTrigger,
  Popover: ContextMenuPopover,
  Menu: ContextMenuMenu,
  Item: DropdownItem,
  ItemIndicator: DropdownItemIndicator,
  Section: DropdownSection,
  SubmenuTrigger: DropdownSubmenuTrigger,
  SubmenuIndicator: DropdownSubmenuIndicator,
  Separator: ContextMenuSeparator,
});

/** The props of all parts by name, such as `ContextMenu["ItemProps"]`. */
export type ContextMenu = {
  Props: ContextMenuRootProps;
  RootProps: ContextMenuRootProps;
  TriggerProps: ContextMenuTriggerProps;
  PopoverProps: ContextMenuPopoverProps;
  MenuProps: ContextMenuMenuProps;
  ItemProps: DropdownItemProps;
  ItemIndicatorProps: DropdownItemIndicatorProps;
  SectionProps: DropdownSectionProps;
  SubmenuTriggerProps: DropdownSubmenuTriggerProps;
  SubmenuIndicatorProps: DropdownSubmenuIndicatorProps;
  SeparatorProps: ContextMenuSeparatorProps;
};

export {
  ContextMenuRoot,
  ContextMenuTrigger,
  ContextMenuPopover,
  ContextMenuMenu,
  ContextMenuSeparator,
} from "./context-menu.tsx";
export type {
  ContextMenuRootProps,
  ContextMenuRootProps as ContextMenuProps,
  ContextMenuTriggerProps,
  ContextMenuPopoverProps,
  ContextMenuMenuProps,
  ContextMenuSeparatorProps,
} from "./context-menu.tsx";

export { contextMenuVariants } from "../../../styles/src/components/context-menu/index.ts";

export type { ContextMenuVariants } from "../../../styles/src/components/context-menu/index.ts";
