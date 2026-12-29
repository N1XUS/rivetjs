import { controllable } from "@rivetjs/cdk/interactions";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import type { OpenValue } from "../app-layout/state.ts";
import { ItemContext } from "./item-context.ts";
import type { ItemContextValue } from "./item-context.ts";

const SLOTS = sidebarVariants();

/** Props of a list of rows. */
export interface SidebarMenuProps extends PartProps<"ul"> {
  /** Draws the line that joins the pages of an item: always, under the pointer, or never. @default true */
  showGuideLines?: boolean | "hover";
}

/** Names how the guide lines are drawn, `undefined` for always. */
const guideLines = (shown: boolean | "hover" | undefined): "hover" | "none" | undefined => {
  if (shown === "hover") return "hover";
  return shown === false ? "none" : undefined;
};

/** A list of rows, one below the other. */
export const SidebarMenu = (props: SidebarMenuProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "showGuideLines"]);
  return (
    <ul
      data-slot="sidebar-menu"
      {...rest}
      data-guide-lines={guideLines(local.showGuideLines)}
      class={composeSlotClassName(SLOTS.menu, local.class)}
    />
  );
};

/** Props of an item: a row, what stands at its end, and the pages below it. */
export interface SidebarMenuItemProps extends PartProps<"li"> {
  /** Lets people fold its pages away. Set by itself when one of the next three is given. @default false */
  expandable?: boolean;
  /** Whether its pages are shown at first. @default false */
  defaultExpanded?: boolean;
  /** Whether its pages are shown: a value, or a signal that follows. */
  isExpanded?: OpenValue;
  /** Called when its pages are shown or folded away. */
  onExpandedChange?: (isExpanded: boolean) => void;
  /** Keeps its pages as they are. @default false */
  isDisabled?: boolean;
}

/** What an item takes for itself, and does not write on its element. */
const OWN = [
  "children",
  "class",
  "defaultExpanded",
  "expandable",
  "isDisabled",
  "isExpanded",
  "onExpandedChange",
] as const;

/** Tells whether an app asked for pages that can be folded away. */
const wantsFold = (props: SidebarMenuItemProps): boolean =>
  !!props.expandable ||
  props.defaultExpanded !== undefined ||
  props.isExpanded !== undefined ||
  props.onExpandedChange !== undefined;

/** One item of the menu, at any depth. */
export const SidebarMenuItem = (props: SidebarMenuItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN);
  const isExpandable = wantsFold(props);
  const item: ItemContextValue = {
    control: controllable<boolean>(
      props.isExpanded,
      isExpandable ? (props.defaultExpanded ?? false) : true,
      props.onExpandedChange,
    ),
    isExpandable,
    isDisabled: () => !!local.isDisabled,
    isOutermost: !useContext(ItemContext),
  };
  return (
    <li
      data-slot="sidebar-menu-item"
      {...rest}
      data-shell-item
      data-shell-follow="x y"
      data-open={item.control.value() ? "" : undefined}
      class={composeSlotClassName(SLOTS.menuItem, local.class)}
    >
      <Provider token={ItemContext} value={item}>
        {local.children}
      </Provider>
    </li>
  );
};

/** Props of the pages below an item. */
export type SidebarMenuSubProps = PartProps<"ul">;

/** The pages of an item. They unfold below it, or open beside it when the menu is icons or stands on top. */
export const SidebarMenuSub = (props: SidebarMenuSubProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div data-shell-branch class={SLOTS.branch()}>
      <ul data-slot="sidebar-menu-sub" {...rest} class={composeSlotClassName(SLOTS.menuSub, local.class)} />
    </div>
  );
};

/** What opens beside a row in a menu of icons, in place of its name alone; the open menu does not show it. */
export const SidebarMenuFlyout = (props: PartProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      data-slot="sidebar-menu-flyout"
      {...rest}
      data-shell-branch
      data-only="beside"
      class={composeSlotClassName(SLOTS.menuFlyout, local.class)}
    />
  );
};
