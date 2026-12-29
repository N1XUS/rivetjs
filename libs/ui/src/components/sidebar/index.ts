import {
  SidebarRoot,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
  SidebarContent,
  SidebarSeparator,
  SidebarInput,
} from "./panel.tsx";
import type {
  SidebarRootProps,
  SidebarContentProps,
  SidebarSeparatorProps,
  SidebarInputProps,
} from "./panel.tsx";
import { SidebarGroup, SidebarGroupLabel, SidebarGroupAction, SidebarGroupContent } from "./group.tsx";
import type { SidebarGroupProps, SidebarGroupLabelProps, SidebarGroupActionProps } from "./group.tsx";
import { SidebarMenu, SidebarMenuItem, SidebarMenuSub, SidebarMenuFlyout } from "./item.tsx";
import type { SidebarMenuProps, SidebarMenuItemProps, SidebarMenuSubProps } from "./item.tsx";
import { SidebarMenuButton, SidebarMenuSubButton, SidebarMenuTrigger } from "./row.tsx";
import type { SidebarMenuButtonProps, SidebarMenuSubButtonProps, SidebarMenuTriggerProps } from "./row.tsx";
import {
  SidebarMenuIndicator,
  SidebarMenuExpand,
  SidebarMenuBadge,
  SidebarMenuChip,
  SidebarMenuAction,
  SidebarMenuActions,
  SidebarMenuSkeleton,
} from "./row-parts.tsx";
import type {
  SidebarMenuIndicatorProps,
  SidebarMenuExpandProps,
  SidebarMenuBadgeProps,
  SidebarMenuChipProps,
  SidebarMenuActionProps,
  SidebarMenuSkeletonProps,
} from "./row-parts.tsx";
import { SidebarPages, SidebarPage } from "./pages.tsx";
import type { SidebarPagesProps, SidebarPageProps } from "./pages.tsx";

/** The menu of an `AppLayout`, with its parts. `MenuSubItem` is an item like any other, under the name of its place. */
export const Sidebar = Object.assign(SidebarRoot, {
  Root: SidebarRoot,
  Trigger: SidebarTrigger,
  Header: SidebarHeader,
  Footer: SidebarFooter,
  Content: SidebarContent,
  Separator: SidebarSeparator,
  Input: SidebarInput,
  Group: SidebarGroup,
  GroupLabel: SidebarGroupLabel,
  GroupAction: SidebarGroupAction,
  GroupContent: SidebarGroupContent,
  Menu: SidebarMenu,
  MenuItem: SidebarMenuItem,
  MenuSub: SidebarMenuSub,
  MenuSubItem: SidebarMenuItem,
  MenuFlyout: SidebarMenuFlyout,
  MenuButton: SidebarMenuButton,
  MenuSubButton: SidebarMenuSubButton,
  MenuTrigger: SidebarMenuTrigger,
  MenuIndicator: SidebarMenuIndicator,
  MenuExpand: SidebarMenuExpand,
  MenuBadge: SidebarMenuBadge,
  MenuChip: SidebarMenuChip,
  MenuAction: SidebarMenuAction,
  MenuActions: SidebarMenuActions,
  MenuSkeleton: SidebarMenuSkeleton,
  Pages: SidebarPages,
  Page: SidebarPage,
});

/** Types of the parts, under the names of the parts. */
export type Sidebar = {
  Props: SidebarRootProps;
  RootProps: SidebarRootProps;
  ContentProps: SidebarContentProps;
  SeparatorProps: SidebarSeparatorProps;
  InputProps: SidebarInputProps;
  GroupProps: SidebarGroupProps;
  GroupLabelProps: SidebarGroupLabelProps;
  GroupActionProps: SidebarGroupActionProps;
  MenuProps: SidebarMenuProps;
  MenuItemProps: SidebarMenuItemProps;
  MenuSubProps: SidebarMenuSubProps;
  MenuButtonProps: SidebarMenuButtonProps;
  MenuSubButtonProps: SidebarMenuSubButtonProps;
  MenuTriggerProps: SidebarMenuTriggerProps;
  MenuIndicatorProps: SidebarMenuIndicatorProps;
  MenuExpandProps: SidebarMenuExpandProps;
  MenuBadgeProps: SidebarMenuBadgeProps;
  MenuChipProps: SidebarMenuChipProps;
  MenuActionProps: SidebarMenuActionProps;
  MenuSkeletonProps: SidebarMenuSkeletonProps;
  PagesProps: SidebarPagesProps;
  PageProps: SidebarPageProps;
};

export {
  SidebarRoot,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
  SidebarContent,
  SidebarSeparator,
  SidebarInput,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuFlyout,
  SidebarMenuButton,
  SidebarMenuSubButton,
  SidebarMenuTrigger,
  SidebarMenuIndicator,
  SidebarMenuExpand,
  SidebarMenuBadge,
  SidebarMenuChip,
  SidebarMenuAction,
  SidebarMenuActions,
  SidebarMenuSkeleton,
  SidebarPages,
  SidebarPage,
};
export type {
  SidebarRootProps,
  SidebarContentProps,
  SidebarSeparatorProps,
  SidebarInputProps,
  SidebarGroupProps,
  SidebarGroupLabelProps,
  SidebarGroupActionProps,
  SidebarMenuProps,
  SidebarMenuItemProps,
  SidebarMenuSubProps,
  SidebarMenuButtonProps,
  SidebarMenuSubButtonProps,
  SidebarMenuTriggerProps,
  SidebarMenuIndicatorProps,
  SidebarMenuExpandProps,
  SidebarMenuBadgeProps,
  SidebarMenuChipProps,
  SidebarMenuActionProps,
  SidebarMenuSkeletonProps,
  SidebarPagesProps,
  SidebarPageProps,
};
export { useSidebarPages } from "@rivetjs/cdk/sidebar/pages";
