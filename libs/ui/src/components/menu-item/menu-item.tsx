// Ported from HeroUI v3.2.6 packages/react/src/components/menu-item/menu-item.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { MenuItem as MenuItemPrimitive } from "@rivetjs/cdk/menu";
import type { MenuItemProps as MenuItemPrimitiveProps, MenuItemRenderProps } from "@rivetjs/cdk/menu";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { Check, ChevronRight, Circle } from "lucide";

import type { MenuItemVariants } from "../../../styles/src/components/menu-item/index.ts";
import { menuItemVariants } from "../../../styles/src/components/menu-item/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";

/** What an entry shares with the marks inside. Empty for marks that stand outside of an entry. */
interface MenuItemContext {
  /** The look of the entry, such as the red one for something dangerous. */
  variant?: MenuItemVariants["variant"];
  /** What the entry knows of itself, such as chosen or with a menu of its own. */
  state?: MenuItemRenderProps;
}

/** Connects an entry with the marks inside. */
const MenuItemContext = createContext<MenuItemContext>({});

/** The functions that give the class of each part. */
type MenuItemSlots = ReturnType<typeof menuItemVariants>;
const SLOTS: Record<string, MenuItemSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (variant: MenuItemVariants["variant"]): MenuItemSlots =>
  (SLOTS[variant ?? "default"] ??= menuItemVariants({ variant }));
/** The classes for a mark, `undefined` outside of an entry. */
const slotsOf = (context: MenuItemContext): MenuItemSlots | undefined =>
  context.state ? slotsFor(context.variant) : undefined;

/** Props of one entry of a menu: what it says and what it does. */
interface MenuItemRootProps<T = object> extends MenuItemPrimitiveProps<T>, MenuItemVariants {}

/** One entry of a menu. It does something, leads to a page, is chosen, or opens a menu of its own. */
const MenuItemRoot = <T extends object = object>(props: MenuItemRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as MenuItemRootProps, ["children", "class", "variant"]);
  /** Our class and the one of the app, which may depend on the state of the entry. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsFor(local.variant).item()) as
      string | ((v: MenuItemRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: MenuItemRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <MenuItemPrimitive class={cls as never} data-slot="menu-item" {...(rest as MenuItemPrimitiveProps)}>
      {(values: MenuItemRenderProps) => {
        const context = {
          /** Read by the marks when asked, so a live prop changes them in place. */
          get variant() {
            return local.variant;
          },
          state: values,
        };
        return (
          <Provider token={MenuItemContext} value={context}>
            {renderChildren(local.children, values)}
          </Provider>
        );
      }}
    </MenuItemPrimitive>
  );
};

/** Props of our own for the mark of a chosen entry. */
interface MenuItemIndicatorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A mark of yours, or a function that gets the state of the entry. @default the mark of `type` */
  children?: Content | ((props: MenuItemRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Which mark we draw: a check, or a dot for one choice out of several. @default "checkmark" */
  type?: "checkmark" | "dot";
}

/** Props of the mark, together with everything a `span` takes. */
type MenuItemIndicatorSpanProps = MenuItemIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof MenuItemIndicatorProps>;

/** The mark of a chosen entry, a check or a dot. Its place stays free while the entry is not chosen. */
const MenuItemIndicator = (props: MenuItemIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "type"]);
  const context = useContext(MenuItemContext);
  /** Whether the entry is chosen now. Outside of an entry it never is. */
  const isSelected = (): boolean => context.state?.isSelected() ?? false;
  /** Which mark we draw, read when asked, so a live prop changes it. */
  const type = () => local.type ?? "checkmark";

  /** What stands in the mark: something of the app, or our check or dot. */
  const content = () => {
    if (typeof local.children === "function" && !isSlot(local.children)) {
      const draw = local.children as (v: MenuItemRenderProps) => Content;
      return draw(context.state ?? ({} as MenuItemRenderProps));
    }
    if (local.children) return local.children as Content;
    if (type() === "dot")
      return (
        <Icon
          icon={Circle}
          data-slot="menu-item-indicator--dot"
          role="presentation"
          fill="currentColor"
          stroke="none"
        />
      );
    // The check is drawn by moving the start of its line.
    return (
      <Icon
        icon={Check}
        data-slot="menu-item-indicator--checkmark"
        role="presentation"
        stroke-dasharray={24}
        stroke-dashoffset={isSelected() ? 48 : 72}
      />
    );
  };

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      data-slot="menu-item-indicator"
      data-type={type()}
      data-visible={isSelected() || undefined}
      {...rest}
    >
      {content()}
    </dom.span>
  );
};

/** Props of our own for the arrow of an entry with a menu of its own. */
interface MenuItemSubmenuIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** An icon of yours in place of the arrow. @default an arrow to the side */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the arrow, together with everything a `span` takes. */
type MenuItemSubmenuIndicatorSpanProps = MenuItemSubmenuIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof MenuItemSubmenuIndicatorProps>;

/** The arrow at the end of an entry that opens a menu of its own. Other entries do not draw it. */
const MenuItemSubmenuIndicator = (props: MenuItemSubmenuIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(MenuItemContext);

  if (!context.state?.hasSubmenu) {
    return null as unknown as JSX.Element;
  }

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.submenuIndicator, local.class)}
      data-slot="submenu-indicator"
      {...rest}
    >
      {local.children ?? <Icon icon={ChevronRight} />}
    </dom.span>
  );
};

export { MenuItemRoot, MenuItemIndicator, MenuItemSubmenuIndicator };

export type {
  MenuItemRootProps,
  MenuItemIndicatorProps,
  MenuItemIndicatorSpanProps,
  MenuItemSubmenuIndicatorProps,
  MenuItemSubmenuIndicatorSpanProps,
};
