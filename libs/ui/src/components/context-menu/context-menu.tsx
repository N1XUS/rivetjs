import { MenuTrigger as MenuTriggerPrimitive, RootMenuTriggerStateContext } from "@rivetjs/cdk/menu";
import type { MenuTriggerProps } from "@rivetjs/cdk/menu";
import { contextMenuUsesLongPress, menuTriggerContextMenuLongPress } from "@rivetjs/cdk/menu/behaviour";
import { longPressEnd, longPressStart } from "@rivetjs/cdk/interactions/long-press";
import { pressProps } from "@rivetjs/cdk/interactions/press";
import { ClearPressResponder, PressResponderContext } from "@rivetjs/cdk/interactions/pressable";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { contextMenuVariants } from "../../../styles/src/components/context-menu/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { DropdownContext, DropdownMenu, popoverContextOf } from "../dropdown/dropdown.tsx";
import type { DropdownMenuProps } from "../dropdown/dropdown.tsx";
import { SeparatorRoot } from "../separator/separator.tsx";
import type { SeparatorRootProps } from "../separator/separator.tsx";
import { SurfaceContext } from "../surface/index.ts";

const SLOTS = contextMenuVariants();

/** What the context menu tells its area and its panel. */
interface ContextMenuContext {
  /** Set while the menu of the browser should appear in place of ours. */
  disabled?: boolean;
}
/** Connects the context menu with the parts inside. */
const ContextMenuContext = createContext<ContextMenuContext>({});
const DISABLED: ContextMenuContext = { disabled: true };
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the root, which holds the area that opens the menu and the menu itself. */
interface ContextMenuRootProps extends Omit<MenuTriggerProps, "trigger"> {
  /** Leaves the menu of the browser in place and never opens ours. Read once. @default false */
  isDisabled?: boolean;
}

/** A menu that opens at the pointer on a right click, and after a long press on touch screens. */
const ContextMenuRoot = (props: ContextMenuRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "isDisabled"]);
  const children = local.children;
  if (local.isDisabled)
    return (
      <Provider token={ContextMenuContext} value={DISABLED}>
        {children}
      </Provider>
    );
  return (
    <MenuTriggerPrimitive {...(rest as MenuTriggerProps)} trigger="contextMenu">
      {children}
    </MenuTriggerPrimitive>
  );
};

/** Props of the area that opens the menu. */
type ContextMenuTriggerProps = Omit<JSX.IntrinsicElements["div"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What people click with the right button, such as a file, a row or a picture. */
  children?: Content;
};

/** The area that opens the menu. Give it `tabIndex={0}` when people should reach it with the keyboard. */
const ContextMenuTrigger = (props: ContextMenuTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The class of the area, ours and the app's together. */
  const cls = () => composeSlotClassName(SLOTS.trigger, local.class);
  if (useContext(ContextMenuContext).disabled)
    return (
      <div class={cls()} data-slot="context-menu-trigger" data-disabled="true" {...rest}>
        {local.children}
      </div>
    );
  const responder = useContext(PressResponderContext) as {
    /** Gets the area, so that the menu knows what opened it. */
    ref?: unknown;
  } | null;
  const state = useContext(RootMenuTriggerStateContext)!;
  // Browsers on iOS send no `contextmenu` event, so a long press takes its place.
  const lp = {
    props: {
      pointerType: "touch" as const,
      /** Opens the menu where the finger rests. */
      onLongPress: (e: {
        /** The element that was pressed. */
        target: Element;
        /** Where the finger is, from the left of the element in px. */
        x: number;
        /** Where the finger is, from the top of the element in px. */
        y: number;
      }) => menuTriggerContextMenuLongPress(e, {}, state),
    },
    state: { timer: undefined, globals: [] },
  };
  const press = pressProps({
    onPressStart: (e) => {
      if (contextMenuUsesLongPress()) longPressStart(lp as never, e);
    },
    onPressEnd: (e) => {
      if (contextMenuUsesLongPress()) longPressEnd(lp as never, e);
    },
  });
  return (
    <div
      class={cls()}
      data-slot="context-menu-trigger"
      {...(press.pressProps as object)}
      {...rest}
      ref={responder?.ref as never}
    >
      <ClearPressResponder>{local.children}</ClearPressResponder>
    </div>
  );
};

/** Props of the panel. By default it opens right at the pointer. */
interface ContextMenuPopoverProps extends Omit<
  PopoverPrimitiveProps,
  "children" | "isOpen" | "triggerRef" | "motion" | "drillIn"
> {
  /** The `ContextMenu.Menu`, with anything of yours above or below it. */
  children?: Content;
  /**
   * The panel opens from the pointer, one mark follows it, and submenus open in the same panel on touch and in
   * narrow windows. `false`: a short fade, as styles alone can do it. Read once.
   * @default true
   */
  isAnimated?: boolean;
}

/** The panel around the menu, which opens where the pointer was. */
const ContextMenuPopover = (props: ContextMenuPopoverProps): JSX.Element | null => {
  portalTheme();
  if (useContext(ContextMenuContext).disabled) return null;
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated"]);
  const outer = useContext(DropdownContext);
  const isStill = (local.isAnimated ?? !outer.isStill) === false;
  const motion = isStill ? undefined : attachPanelMotion;
  // Without this the menu of a submenu would open a second panel, in the wrong place.
  const dropdown = popoverContextOf(outer, isStill);
  /** Our class and the one of the app, which may depend on the state of the panel. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, SLOTS.popover()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The panel itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <PopoverPrimitive
      data-slot="context-menu-popover"
      {...(rest as PopoverPrimitiveProps)}
      class={cls as never}
      motion={motion}
    >
      {local.children}
    </PopoverPrimitive>
  );
  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      <Provider token={DropdownContext} value={dropdown}>
        {content()}
      </Provider>
    </Provider>
  );
};

/** Props of the list of actions. */
type ContextMenuMenuProps<T extends object = object> = Omit<
  DropdownMenuProps<T>,
  "placement" | "offset" | "crossOffset" | "shouldFlip" | "isAnimated"
>;

/**
 * The list of actions. It stands in a `ContextMenu.Popover` and takes the same items as a `Dropdown.Menu`.
 */
function ContextMenuMenu<T extends object = object>(props: ContextMenuMenuProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as ContextMenuMenuProps<object>, ["class"]);
  return (
    <DropdownMenu
      data-slot="context-menu-menu"
      {...(rest as DropdownMenuProps<object>)}
      class={composeSlotClassName(SLOTS.menu, local.class as string | undefined)}
    />
  );
}

/** Props of the line between two groups of items. */
type ContextMenuSeparatorProps = SeparatorRootProps;

/** A thin line between two groups of items. */
const ContextMenuSeparator = (props: ContextMenuSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <SeparatorRoot
      {...rest}
      class={composeSlotClassName(SLOTS.separator, local.class as string | undefined)}
    />
  );
};

export { ContextMenuRoot, ContextMenuTrigger, ContextMenuPopover, ContextMenuMenu, ContextMenuSeparator };
export type {
  ContextMenuRootProps,
  ContextMenuTriggerProps,
  ContextMenuPopoverProps,
  ContextMenuMenuProps,
  ContextMenuSeparatorProps,
};
