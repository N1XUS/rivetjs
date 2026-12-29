import "../../../out/chip.css";
import "../../../out/sidebar.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const sidebarVariants = tv({
  slots: {
    base: "sidebar",
    branch: "sidebar__branch",
    content: "sidebar__content",
    footer: "sidebar__footer",
    group: "sidebar__group",
    groupAction: "sidebar__group-action",
    groupContent: "sidebar__group-content",
    groupLabel: "sidebar__group-label",
    groupLine: "sidebar__group-line",
    header: "sidebar__header",
    inner: "sidebar__inner",
    line: "sidebar__line",
    input: "sidebar__input",
    mark: "sidebar__mark",
    menu: "sidebar__menu",
    menuAction: "sidebar__menu-action",
    menuActions: "sidebar__menu-actions",
    menuBadge: "sidebar__menu-badge",
    menuBadgeCount: "sidebar__menu-badge-count",
    menuBadgeDot: "sidebar__menu-badge-dot",
    menuButton: "sidebar__menu-button",
    menuChip: "sidebar__menu-chip",
    menuExpand: "sidebar__menu-expand",
    menuFlyout: "sidebar__menu-flyout",
    menuIndicator: "sidebar__menu-indicator",
    menuItem: "sidebar__menu-item",
    menuSkeleton: "sidebar__menu-skeleton",
    menuSkeletonIcon: "sidebar__menu-skeleton-icon",
    menuSkeletonText: "sidebar__menu-skeleton-text",
    menuSub: "sidebar__menu-sub",
    page: "sidebar__page",
    pages: "sidebar__pages",
    separator: "sidebar__separator",
  },
});

export type SidebarVariants = VariantProps<typeof sidebarVariants>;
