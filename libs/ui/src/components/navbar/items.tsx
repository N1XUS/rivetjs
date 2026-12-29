import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { navbarVariants } from "../../../styles/src/components/navbar/index.ts";
import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useLayoutContext } from "../app-layout/context.ts";
import { Ground } from "../app-layout/ground.tsx";
import { MoreLinks } from "../app-layout/more.tsx";
import { Marks } from "../sidebar/marks.tsx";
import { SidebarMenuButton } from "../sidebar/row.tsx";
import type { SidebarMenuButtonProps } from "../sidebar/row.tsx";

const SLOTS = navbarVariants();
const LAYOUT_SLOTS = appLayoutVariants();
const MENU_SLOTS = sidebarVariants();

/** Props of the links of a bar. */
export interface NavbarContentProps extends PartProps<"nav"> {
  /** `Navbar.Item`s, or list items of your own. */
  children?: Content;
}

/**
 * The links of the bar, written once: a row beside the brand in a window, a panel over the page on a phone. Links that find no room in the
 * row stand behind "More".
 */
export const NavbarContent = (props: NavbarContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const layout = useLayoutContext("Navbar.Content");
  return (
    <div data-shell-menu data-shell-corner="menu" class={SLOTS.links()}>
      <Ground class={LAYOUT_SLOTS.menuGround()} />
      <div data-shell-menu-inner class={SLOTS.linksInner()}>
        <nav
          data-slot="navbar-content"
          aria-label={layout.label("menu")}
          {...rest}
          data-shell-nav
          class={composeSlotClassName(SLOTS.content, local.class)}
        >
          <Marks />
          <ul class={MENU_SLOTS.menu()}>
            {local.children}
            <MoreLinks />
          </ul>
        </nav>
      </div>
    </div>
  );
};

/** Props of a link in the bar. */
export type NavbarItemProps = SidebarMenuButtonProps;

/** A link of the bar with `href`, a button without. Stands in `Navbar.Content`. */
export const NavbarItem = (props: NavbarItemProps): JSX.Element => (
  <li data-shell-item data-shell-follow="x y" class={MENU_SLOTS.menuItem()}>
    <SidebarMenuButton data-slot="navbar-item" {...props} />
  </li>
);

/** Props of the gap that pushes what follows to the end of the bar. */
export type NavbarSpacerProps = ElementProps<"div">;

/** Takes the free room of the bar, so that what follows stands at its end. */
export const NavbarSpacer = (props: NavbarSpacerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      data-slot="navbar-spacer"
      aria-hidden="true"
      {...rest}
      data-shell-room=""
      class={composeSlotClassName(SLOTS.spacer, local.class)}
    />
  );
};

/** Props of a line of text in the bar. */
export type NavbarLabelProps = PartProps<"span">;

/** A line of quiet text in the bar. */
export const NavbarLabel = (props: NavbarLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <span data-slot="navbar-label" {...rest} class={composeSlotClassName(SLOTS.label, local.class)} />;
};

/** Props of the line between two things in the bar. */
export type NavbarSeparatorProps = ElementProps<"i">;

/** A short upright line between two things in the bar. */
export const NavbarSeparator = (props: NavbarSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <i
      data-slot="navbar-separator"
      aria-hidden="true"
      {...rest}
      class={composeSlotClassName(SLOTS.separator, local.class)}
    />
  );
};
