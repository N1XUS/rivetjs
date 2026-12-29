// Ported from HeroUI v3.2.6 packages/react/src/components/dropdown/dropdown.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import {
  Menu as MenuPrimitive,
  MenuTrigger as MenuTriggerPrimitive,
  SubmenuTrigger as SubmenuTriggerPrimitive,
} from "@rivetjs/cdk/menu";
import type {
  MenuProps as MenuPrimitiveProps,
  MenuRenderProps,
  MenuTriggerProps,
  SubmenuTriggerProps,
} from "@rivetjs/cdk/menu";
import { attachPanelMotion, drillIn } from "@rivetjs/cdk/panel-motion";
import { attachRowMark } from "@rivetjs/cdk/row-mark";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { DropdownVariants } from "../../../styles/src/components/dropdown/index.ts";
import { dropdownVariants } from "../../../styles/src/components/dropdown/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { menuItemVariants } from "../../../styles/src/components/menu-item/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { KbdAbbr, KbdContent, KbdRoot } from "../kbd/kbd.tsx";
import { kbdKeysMap } from "../kbd/kbd.constants.ts";
import type { KbdKey } from "../kbd/kbd.constants.ts";
import { LabelRoot } from "../label/label.tsx";
import { MenuItemIndicator, MenuItemRoot, MenuItemSubmenuIndicator } from "../menu-item/index.ts";
import type {
  MenuItemIndicatorSpanProps,
  MenuItemRootProps,
  MenuItemSubmenuIndicatorSpanProps,
} from "../menu-item/menu-item.tsx";
import { MenuSectionRoot } from "../menu-section/index.ts";
import type { MenuSectionRootProps } from "../menu-section/index.ts";
import { SurfaceContext } from "../surface/index.ts";
import { portalTheme } from "../../utils/portal-theme.ts";

/** What the dropdown tells its parts. Empty for parts that stand outside of a `Dropdown`. */
type DropdownContext = {
  /** Set inside of a `Dropdown`: parts outside of one take only the classes of the app. */
  inDropdown?: boolean;
  /**
   * Set inside of a `Dropdown.Popover`, whose menu needs no panel of its own. A submenu starts without it
   * again.
   */
  inPopover?: boolean;
  /** Set by a panel with `isAnimated={false}`, so that its submenus do not move either. */
  isStill?: boolean;
};

/** Connects the dropdown with the parts inside. */
const DropdownContext = createContext<DropdownContext>({});

const ROOT_CONTEXT: DropdownContext = { inDropdown: true };
const POPOVER_CONTEXT: DropdownContext = { inDropdown: true, inPopover: true };
const LONE_POPOVER_CONTEXT: DropdownContext = { inPopover: true };
/**
 * What a panel tells the menu inside: that it has a panel already, and whether anything moves. `ContextMenu`
 * uses it too.
 */
const popoverContextOf = (context: DropdownContext, isStill = false): DropdownContext => {
  const own = context.inDropdown ? POPOVER_CONTEXT : LONE_POPOVER_CONTEXT;
  return isStill ? { ...own, isStill } : own;
};
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** The functions that give the class of each part. */
type DropdownSlots = ReturnType<typeof dropdownVariants>;
let SLOTS: DropdownSlots | undefined;
/** The classes for a part, `undefined` outside of a `Dropdown`. */
const slotsOf = (context: DropdownContext): DropdownSlots | undefined =>
  context.inDropdown ? (SLOTS ??= dropdownVariants()) : undefined;

/** Props of the root, which holds what opens the menu and the menu itself. */
interface DropdownRootProps extends MenuTriggerProps, DropdownVariants {
  /** Does nothing: the root draws no element. Give the class to the trigger, the panel or the menu. */
  class?: string;
}

/** A menu of actions behind a button. The first child is the button, then follows a `Dropdown.Menu`. */
const DropdownRoot = (props: DropdownRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children"]);
  /** The dropdown itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <MenuTriggerPrimitive {...(rest as MenuTriggerProps)}>{local.children}</MenuTriggerPrimitive>
  );

  return (
    <Provider token={DropdownContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of the button that opens the menu. */
interface DropdownTriggerProps extends ButtonProps {}

/**
 * A plain button that opens the menu, without the look of our `Button`. For that look take a `Button` in its
 * place.
 */
const DropdownTrigger = (props: DropdownTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(DropdownContext);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as
      string | ((v: ButtonRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return <Button class={cls as never} data-slot="dropdown-trigger" {...(rest as ButtonProps)} />;
};

/** Props of the panel, which also say on which side of the button it opens. */
interface DropdownPopoverProps
  extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn">, DropdownVariants {
  /** The `Dropdown.Menu`, with anything of yours above or below it. */
  children: Content;
  /**
   * The panel comes out of its button and goes back into it, one mark follows the pointer, and submenus open in the
   * same panel on touch and in narrow windows. `false`: a short fade, as styles alone can do it. Read once.
   * @default true
   */
  isAnimated?: boolean;
}

/**
 * The panel around the menu. Only needed to style it or to put more than the menu in it: a `Dropdown.Menu`
 * alone makes one.
 */
const DropdownPopover = (props: DropdownPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated"]);
  const context = useContext(DropdownContext);
  const isStill = (local.isAnimated ?? !context.isStill) === false;
  const motion = isStill ? undefined : attachPanelMotion;
  /** Our class and the one of the app, which may depend on the state of the panel. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.popover()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The panel itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <PopoverPrimitive
      {...(rest as PopoverPrimitiveProps)}
      class={cls as never}
      data-slot="dropdown-popover"
      motion={motion}
    >
      {local.children}
    </PopoverPrimitive>
  );

  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      <Provider token={DropdownContext} value={popoverContextOf(context, isStill)}>
        {content()}
      </Provider>
    </Provider>
  );
};

/**
 * Props of the list of actions. `placement`, `offset` and the like go to the panel that it makes without a
 * `Dropdown.Popover`.
 */
interface DropdownMenuProps<T extends object = object>
  extends
    Omit<MenuPrimitiveProps<T>, "rowMark">,
    DropdownVariants,
    Pick<DropdownPopoverProps, "placement" | "offset" | "crossOffset" | "shouldFlip" | "isAnimated"> {}

/** The list of actions. Without a `Dropdown.Popover` around it, it makes its panel itself. */
function DropdownMenu<T extends object = object>(props: DropdownMenuProps<T>): JSX.Element {
  const [local, others] = splitLive(props as DropdownMenuProps<object>, ["class"]);
  const [popover, rest] = splitLive(others, [
    "placement",
    "offset",
    "crossOffset",
    "shouldFlip",
    "isAnimated",
  ]);
  const context = useContext(DropdownContext);
  /** Our class and the one of the app, which may depend on the state of the menu. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.menu()) as
      string | ((v: MenuRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: MenuRenderProps) => renderClass(classOf(), values)
    : classOf();
  const rowMark = (popover.isAnimated ?? !context.isStill) === false ? undefined : attachRowMark;
  /** The list itself, made where the panel needs it. */
  const menu = () => (
    <MenuPrimitive
      class={cls as never}
      data-selection-mode={(rest as MenuPrimitiveProps<object>).selectionMode}
      data-slot="dropdown-menu"
      rowMark={rowMark}
      {...(rest as MenuPrimitiveProps<object>)}
    />
  );

  return context.inPopover || !context.inDropdown ? (
    menu()
  ) : (
    <DropdownPopover {...(popover as Omit<DropdownPopoverProps, "children">)}>{menu()}</DropdownPopover>
  );
}

/** Props of one action of the menu. */
interface DropdownItemProps extends MenuItemRootProps {
  /** An icon in front of the name, from lucide. Whether there is one is read once. */
  icon?: IconNode;
  /** A quieter second line below the name. Whether there is one is read once. */
  description?: Content;
  /**
   * The keys that do the same, at the end of the row: `"command+N"` with signs for the keys we know, or
   * content of yours. It only shows them. Whether there are any is read once.
   */
  shortcut?: string | Content;
}

let ITEM_SLOTS: ReturnType<typeof menuItemVariants> | undefined;

/** Turns `"command+shift+D"` into signs for the keys we know and text for the rest. */
const shortcutParts = (text: string): Content =>
  text
    .split("+")
    .map((key) =>
      key in kbdKeysMap ? <KbdAbbr keyValue={key as KbdKey} /> : <KbdContent>{key}</KbdContent>,
    );

/** One action of the menu. A plain text as child is its name, also for people who type to find it. */
const DropdownItem = (props: DropdownItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "description", "icon", "shortcut", "textValue"]);
  const children = local.children;
  const text = typeof children === "string" ? children : undefined;
  // Which parts there are is decided once, what they say stays live.
  const hasIcon = local.icon !== undefined;
  const hasDescription = local.description !== undefined;
  const hasShortcut = local.shortcut !== undefined;
  if (text === undefined && !hasIcon && !hasDescription && !hasShortcut)
    return <MenuItemRoot {...rest} children={children} textValue={local.textValue} />;
  const slots = (ITEM_SLOTS ??= menuItemVariants());
  /** The parts of the row in their order, made inside of the item so that they find its context. */
  const content = (): Content => {
    const label = text !== undefined ? <LabelRoot>{text}</LabelRoot> : (children as Content);
    const parts: Content[] = [];
    if (hasIcon) parts.push(<Icon class={slots.icon()} icon={local.icon!} size={16} />);
    parts.push(
      hasDescription ? (
        <div class={slots.text()}>
          {label}
          <DescriptionRoot>{local.description}</DescriptionRoot>
        </div>
      ) : (
        label
      ),
    );
    if (hasShortcut) {
      const shortcut = local.shortcut;
      parts.push(
        <KbdRoot class={slots.shortcut()} slot="keyboard" variant="light">
          {typeof shortcut === "string" ? shortcutParts(shortcut) : shortcut}
        </KbdRoot>,
      );
    }
    return parts;
  };

  return <MenuItemRoot {...rest} children={content} textValue={local.textValue ?? text} />;
};

/** Props of the arrow at the end of a row that opens a submenu. */
type DropdownSubmenuIndicatorProps = MenuItemSubmenuIndicatorSpanProps;

/** The arrow at the end of a row, which says that a submenu follows. */
const DropdownSubmenuIndicator = (props: DropdownSubmenuIndicatorProps): JSX.Element => (
  <MenuItemSubmenuIndicator {...props} />
);

/** Props of a row together with the submenu that it opens. */
type DropdownSubmenuTriggerProps = Omit<SubmenuTriggerProps, "drillIn">;

/**
 * Holds a `Dropdown.Item` and the `Dropdown.Menu` that it opens: beside the menu with a mouse, in the same
 * panel on touch and in narrow windows.
 */
const DropdownSubmenuTrigger = (props: DropdownSubmenuTriggerProps): JSX.Element => {
  const isStill = useContext(DropdownContext).isStill;
  const context = isStill ? { ...ROOT_CONTEXT, isStill } : ROOT_CONTEXT;
  const inside = isStill ? undefined : drillIn;
  return (
    <Provider token={DropdownContext} value={context}>
      {(<SubmenuTriggerPrimitive {...props} drillIn={inside} />) as JSX.Element}
    </Provider>
  );
};

/** Props of the mark in front of a selected row. */
type DropdownItemIndicatorProps = MenuItemIndicatorSpanProps;

/** The mark in front of a selected row: a check, or a dot with `type="dot"`. */
const DropdownItemIndicator = (props: DropdownItemIndicatorProps): JSX.Element => (
  <MenuItemIndicator {...props} />
);

/** Props of a group of items inside the menu. */
type DropdownSectionProps = MenuSectionRootProps;

/** A group of items under a `Header`. It can have a selection of its own. */
const DropdownSection = (props: DropdownSectionProps): JSX.Element => <MenuSectionRoot {...props} />;

export {
  DropdownContext,
  popoverContextOf,
  DropdownItem,
  DropdownItemIndicator,
  DropdownMenu,
  DropdownPopover,
  DropdownRoot,
  DropdownSection,
  DropdownSubmenuIndicator,
  DropdownSubmenuTrigger,
  DropdownTrigger,
};

export type {
  DropdownItemIndicatorProps,
  DropdownItemProps,
  DropdownMenuProps,
  DropdownPopoverProps,
  DropdownRootProps,
  DropdownSectionProps,
  DropdownSubmenuIndicatorProps,
  DropdownSubmenuTriggerProps,
  DropdownTriggerProps,
};
