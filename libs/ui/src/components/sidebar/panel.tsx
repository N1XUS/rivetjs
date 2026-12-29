import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { useLayoutContext } from "../app-layout/context.ts";
import { PanelEdge } from "../app-layout/edge.tsx";
import type { PanelWidthProps } from "../app-layout/edge.tsx";
import { MoreLinks } from "../app-layout/more.tsx";
import { Ground } from "../app-layout/ground.tsx";
import { PanelTrigger } from "../app-layout/trigger.tsx";
import type { PanelTriggerProps } from "../app-layout/trigger.tsx";
import { Marks } from "./marks.tsx";

const SLOTS = sidebarVariants();
const LAYOUT_SLOTS = appLayoutVariants();

/** Props of the menu of a layout. */
export interface SidebarRootProps extends PartProps<"div">, PanelWidthProps {}

/** The menu of an `AppLayout`: beside the page, as icons, on top, or over the page of a phone. */
export const SidebarRoot = (props: SidebarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "maxWidth", "minWidth", "resizable"]);
  useLayoutContext("Sidebar");
  return (
    <div
      data-slot="sidebar"
      {...rest}
      data-shell-menu
      data-shell-follow="x"
      class={composeSlotClassName(SLOTS.base, local.class)}
    >
      <Ground class={LAYOUT_SLOTS.menuGround()} />
      <i aria-hidden="true" data-shell-follow="x" class={SLOTS.line()} />
      <div data-shell-menu-inner data-shell-follow="x y" class={SLOTS.inner()}>
        {local.children}
      </div>
      {local.resizable ? (
        <PanelEdge panel="menu" minWidth={local.minWidth} maxWidth={local.maxWidth} />
      ) : null}
    </div>
  );
};

/** Opens and shuts the menu; stands anywhere in the layout, usually first in the bar. */
export const SidebarTrigger = (props: PanelTriggerProps): JSX.Element => (
  <PanelTrigger {...props} panel="menu" />
);

/** Props of a plain region of the menu. */
export type SidebarRegionProps = PartProps<"div">;

/** What stands above the rows and does not scroll with them, such as a button to switch the workspace. */
export const SidebarHeader = (props: SidebarRegionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <div data-slot="sidebar-header" {...rest} class={composeSlotClassName(SLOTS.header, local.class)} />;
};

/** What stands below the rows and does not scroll with them, such as the person who is signed in. */
export const SidebarFooter = (props: SidebarRegionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      data-slot="sidebar-footer"
      {...rest}
      data-shell-follow="y"
      class={composeSlotClassName(SLOTS.footer, local.class)}
    />
  );
};

/** Props of the part that holds the rows. */
export type SidebarContentProps = PartProps<"nav">;

/** The rows of the menu, the part that scrolls. */
export const SidebarContent = (props: SidebarContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const layout = useLayoutContext("Sidebar.Content");
  return (
    <nav
      data-slot="sidebar-content"
      aria-label={layout.label("menu")}
      {...rest}
      data-shell-nav
      class={composeSlotClassName(SLOTS.content, local.class)}
    >
      <Marks />
      {local.children}
      {layout.isOnTop() ? (
        <ul class={SLOTS.menu()}>
          <MoreLinks />
        </ul>
      ) : null}
    </nav>
  );
};

/** Props of the line between two groups. */
export type SidebarSeparatorProps = ElementProps<"hr">;

/** A line between two groups of rows. */
export const SidebarSeparator = (props: SidebarSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <hr data-slot="sidebar-separator" {...rest} class={composeSlotClassName(SLOTS.separator, local.class)} />
  );
};

/** Props of the field that filters the menu. */
export type SidebarInputProps = ElementProps<"input">;

/** A field in the menu, such as one that filters the rows. */
export const SidebarInput = (props: SidebarInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <input data-slot="sidebar-input" {...rest} class={composeSlotClassName(SLOTS.input, local.class)} />;
};
