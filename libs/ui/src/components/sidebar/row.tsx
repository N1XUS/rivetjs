import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps, PressEvent } from "@rivetjs/cdk/button";
import { Link } from "@rivetjs/cdk/link";
import type { LinkProps } from "@rivetjs/cdk/link";
import { RouterContext } from "@rivetjs/cdk/links";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useLayoutContext } from "../app-layout/context.ts";
import { isSet, linkExtras, NATIVE_ROUTER } from "../app-layout/link.ts";
import type { Flag } from "../app-layout/link.ts";
import { expandedWord, toggleItem, useItem } from "./item-context.ts";

const SLOTS = sidebarVariants();

/** How long the menu of a phone stays after a choice, in ms: the mark is seen on its way to the chosen row. */
const SEEN = 210;

/** What a row takes beside the props of a link and of a button. */
interface RowOptions {
  /** Address of the page. Without it the row is a button. */
  href?: string;
  /** Marks the page one is on, also for screen readers. */
  isCurrent?: Flag;
  /** Marks the row without telling screen readers that it is the page one is on. */
  isActive?: Flag;
  /** Loads the document anew in place of a quiet change of the page. @default false */
  forceReload?: boolean;
  /** Shuts the menu of a phone after the press. @default true, false for a row that opens a popover or a dropdown */
  closeMobileOnAction?: boolean;
  /** Height of the row, for two lines or a picture `lg`. @default "default" */
  size?: "sm" | "default" | "lg";
  /** Draws a hairline around the row. @default "default" */
  variant?: "default" | "outline";
  /** Added to our classes, and wins over them. */
  class?: string;
  /** An icon first, then the words in a `span`, and an indicator or a chip at the end. */
  children?: Content;
}

/** Props of a row that leads to a page or does something. */
export type SidebarMenuButtonProps = RowOptions &
  Omit<ButtonProps, "children" | "class"> &
  Omit<LinkProps, "children" | "class" | "href" | keyof ButtonProps>;

/** What a row keeps to itself, and does not hand to the link or the button. */
const OWN = [
  "children",
  "class",
  "closeMobileOnAction",
  "forceReload",
  "isActive",
  "isCurrent",
  "onPress",
  "size",
  "variant",
] as const;

/** Gives plain text a `span` of its own, so that it can fade while the menu gets narrow. */
const wordsOf = (children: Content): Content =>
  typeof children === "string" ? <span>{children}</span> : children;

/** Tells whether a press opens something beside the row, such as the menu of a person. That needs the row to stay. */
const opensPopup = ({ target }: PressEvent): boolean =>
  target.hasAttribute("aria-haspopup") || target.hasAttribute("aria-expanded");

/** A row of the menu: a link with `href`, a button without. */
export const SidebarMenuButton = (props: SidebarMenuButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN);
  const layout = useLayoutContext("Sidebar.MenuButton");
  const { href, forceReload } = props;
  /** Runs the action of the app, then shuts the menu of a phone, unless the row opens something itself. */
  const press = (event: PressEvent): void => {
    local.onPress?.(event as never);
    if (local.closeMobileOnAction ?? !opensPopup(event)) setTimeout(layout.closeMenu, SEEN);
  };
  /** The row as a link. */
  const link = (): JSX.Element => (
    <Link
      data-slot="sidebar-menu-button"
      {...(rest as LinkProps)}
      {...linkExtras(props)}
      data-shell-row
      data-size={local.size ?? "default"}
      data-variant={local.variant ?? "default"}
      data-active={isSet(local.isActive) ? "" : undefined}
      aria-current={isSet(local.isCurrent) ? "page" : undefined}
      class={composeSlotClassName(SLOTS.menuButton, local.class)}
      onPress={(event) => press(event)}
    >
      {wordsOf(local.children)}
    </Link>
  );
  if (href !== undefined && forceReload)
    return (
      <Provider token={RouterContext} value={NATIVE_ROUTER}>
        {link()}
      </Provider>
    );
  if (href !== undefined) return link();
  return (
    <Button
      data-slot="sidebar-menu-button"
      {...(rest as ButtonProps)}
      data-shell-row
      data-size={local.size ?? "default"}
      data-variant={local.variant ?? "default"}
      data-active={isSet(local.isActive) ? "" : undefined}
      aria-current={isSet(local.isCurrent) ? "page" : undefined}
      class={composeSlotClassName(SLOTS.menuButton, local.class)}
      onPress={(event) => press(event)}
    >
      {wordsOf(local.children)}
    </Button>
  );
};

/** Props of a row below an item. */
export type SidebarMenuSubButtonProps = SidebarMenuButtonProps;

/** A row among the pages of an item. */
export const SidebarMenuSubButton = (props: SidebarMenuSubButtonProps): JSX.Element => (
  <SidebarMenuButton data-slot="sidebar-menu-sub-button" {...props} />
);

/** Props of a row that only folds and unfolds the pages of its item. */
export interface SidebarMenuTriggerProps extends PartProps<"button"> {
  /** Height of the row, for two lines or a picture `lg`. @default "default" */
  size?: "sm" | "default" | "lg";
}

/** A row that is no page itself: it folds and unfolds the pages of its item. */
export const SidebarMenuTrigger = (props: SidebarMenuTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "size"]);
  const layout = useLayoutContext("Sidebar.MenuTrigger");
  const item = useItem("Sidebar.MenuTrigger");
  return (
    <button
      type="button"
      data-slot="sidebar-menu-trigger"
      {...rest}
      disabled={item.isDisabled()}
      data-shell-row
      data-size={local.size ?? "default"}
      aria-expanded={expandedWord(item, layout)}
      class={composeSlotClassName(SLOTS.menuButton, local.class)}
      onClick={(event) => toggleItem(item, layout, event.currentTarget)}
    >
      {wordsOf(local.children)}
    </button>
  );
};
