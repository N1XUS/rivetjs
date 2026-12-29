import { attachHoldMenu } from "@rivetjs/cdk/hold-menu";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { holdMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";
import type { HoldMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { Hold, HoldArea, HoldButton, HoldItem, HoldLayer, holdOf, HoldTrigger } from "./hold.tsx";
import type {
  HoldAreaProps,
  HoldButtonProps,
  HoldItemProps,
  HoldRootProps,
  HoldState,
  HoldTriggerProps,
} from "./hold.tsx";

const SLOTS = holdMenuVariants();

/** What `useHoldMenu()` gives, and what a `render` function gets. */
export interface HoldMenuState extends HoldState {}

/** Opens and closes it from anything inside of `HoldMenu`. */
export const useHoldMenu = (): HoldMenuState => holdOf("useHoldMenu").state;

/** Props of the root, which draws no element of its own. */
export interface HoldMenuRootProps extends HoldRootProps {}

/** Connects a trigger with the menu that drops out of it when it is held. */
export const HoldMenuRoot = (props: HoldMenuRootProps): JSX.Element => (
  <Hold attach={attachHoldMenu} {...props} />
);

/** Props of the trigger, which takes every attribute of a button. */
export interface HoldMenuTriggerProps extends HoldTriggerProps {}

/** The button that is held, such as a photo. A copy of it is lifted over the page. */
export const HoldMenuTrigger = (props: HoldMenuTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <HoldTrigger
      {...rest}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      name="HoldMenu"
      slot="hold-menu-trigger"
    />
  );
};

/** Props of the area, which takes every attribute of a `div`. */
export interface HoldMenuAreaProps extends HoldAreaProps {}

/**
 * In place of the trigger, for an item with links, buttons or fields in it. A press on those stays their own, a hold anywhere opens the
 * actions. It is no button itself, so give keyboards a `HoldMenu.Button` in it.
 */
export const HoldMenuArea = (props: HoldMenuAreaProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <HoldArea
      {...rest}
      class={composeSlotClassName(SLOTS.area, local.class)}
      name="HoldMenu"
      slot="hold-menu-area"
    />
  );
};

/** Props of the button in an area, which takes every attribute of a button. */
export interface HoldMenuButtonProps extends HoldButtonProps {}

/** The way to the actions that can be seen. It gets the focus back. */
export const HoldMenuButton = (props: HoldMenuButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <HoldButton
      {...rest}
      class={composeSlotClassName(SLOTS.button, local.class)}
      name="HoldMenu"
      slot="hold-menu-button"
    />
  );
};

/** Props of the menu, which takes every attribute of a `div`. */
export interface HoldMenuMenuProps extends PartProps<"div"> {
  /** The actions: one `HoldMenu.Item` for each. */
  children?: Content;
  /** Name of the menu. Without it, the name of the trigger. */
  "aria-label"?: string;
  /** Classes for the element between the page and the menu. */
  backdropClass?: string;
}

/** The menu with the actions, on top of the page while it is needed. */
export const HoldMenuMenu = (props: HoldMenuMenuProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["aria-label", "backdropClass", "children", "class"]);
  const context = holdOf("HoldMenu.Menu");
  return (
    <HoldLayer
      slot="hold-menu-layer"
      class={SLOTS.layer()}
      backdropClass={composeSlotClassName(SLOTS.backdrop, local.backdropClass)}
    >
      <div
        data-slot="hold-menu"
        {...rest}
        class={composeSlotClassName(SLOTS.menu, local.class)}
        data-hold-menu=""
        role="menu"
        tabIndex={-1}
        aria-label={local["aria-label"]}
        aria-labelledby={local["aria-label"] ? undefined : context.trigger()?.id}
      >
        {local.children}
      </div>
    </HoldLayer>
  );
};

/** Props of one action in the menu, which is a button or a link. */
export interface HoldMenuItemProps extends HoldItemProps {
  /** Stands at the end of the line, after the words. */
  icon?: Content;
  /** `"danger"` for an action that takes something away. @default "default" */
  color?: HoldMenuVariants["color"];
  /**
   * The action takes the item away. The lifted item disappears, then `onAction` is called: remove the item from your data there. An
   * item that is still on the page after that comes back.
   */
  isDismissing?: boolean;
}

/** One action with its words and an icon. */
export const HoldMenuItem = (props: HoldMenuItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color", "icon"]);
  return (
    <HoldItem
      {...rest}
      class={holdMenuVariants({ color: local.color }).item({ class: local.class })}
      name="HoldMenu"
      slot="hold-menu-item"
    >
      <span class={SLOTS.itemLabel()}>{local.children}</span>
      {local.icon}
    </HoldItem>
  );
};
