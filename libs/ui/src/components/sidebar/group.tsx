import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = sidebarVariants();

/** Props of a group of rows and of what it holds. */
export interface SidebarGroupProps extends PartProps<"div"> {
  /** Pushes the group to the lower end of the menu, for help or settings. @default false */
  atEnd?: boolean;
  /**
   * What a narrow menu makes of the group: its icons stay, or the whole group fades away with the names. Hide what says nothing without
   * words, such as a list of chats, and put it last. @default "icons"
   */
  whenNarrow?: "icons" | "hide";
}

/** Rows that belong together, with a name above them. */
export const SidebarGroup = (props: SidebarGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["atEnd", "whenNarrow", "class"]);
  return (
    <div
      role="group"
      data-slot="sidebar-group"
      {...rest}
      data-at-end={local.atEnd ? "" : undefined}
      data-shell-fade={local.whenNarrow === "hide" ? "words" : undefined}
      data-shell-window={local.whenNarrow === "hide" ? "" : undefined}
      class={composeSlotClassName(SLOTS.group, local.class)}
    />
  );
};

/** Props of the name of a group. */
export type SidebarGroupLabelProps = PartProps<"div">;

/** The name of a group. In a menu of icons a short line stands in its place. */
export const SidebarGroupLabel = (props: SidebarGroupLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="sidebar-group-label"
      {...rest}
      class={composeSlotClassName(SLOTS.groupLabel, local.class)}
    >
      <span data-shell-fade="words">{local.children}</span>
      <i aria-hidden="true" data-shell-fade="rail" class={SLOTS.groupLine()} />
    </div>
  );
};

/** Props of the button beside the name of a group. */
export type SidebarGroupActionProps = PartProps<"button">;

/** A small button beside the name of a group, such as one that adds something to it. */
export const SidebarGroupAction = (props: SidebarGroupActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <button
      type="button"
      data-slot="sidebar-group-action"
      {...rest}
      data-shell-fade="ends"
      class={composeSlotClassName(SLOTS.groupAction, local.class)}
    />
  );
};

/** What a group holds below its name, for a wrapper of your own around the rows. */
export const SidebarGroupContent = (props: PartProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      data-slot="sidebar-group-content"
      {...rest}
      class={composeSlotClassName(SLOTS.groupContent, local.class)}
    />
  );
};
