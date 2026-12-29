// Ported from HeroUI v3.2.6 packages/react/src/components/list-box-item/list-box-item.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ListBoxItem as ListBoxItemPrimitive } from "@rivetjs/cdk/listbox";
import type {
  ListBoxItemProps as ListBoxItemPrimitiveProps,
  ListBoxItemRenderProps,
} from "@rivetjs/cdk/listbox";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot, slotText } from "@rivetjs/runtime/slot";
import { Check } from "lucide";

import type { ListBoxItemVariants } from "../../../styles/src/components/list-box-item/index.ts";
import { listboxItemVariants } from "../../../styles/src/components/list-box-item/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";

/** What an option shares with the mark inside. Empty for a mark that stands outside of an option. */
interface ListBoxItemContext {
  /** The look of the option, such as the red one for something dangerous. */
  variant?: ListBoxItemVariants["variant"];
  /** What the option knows of itself, such as chosen or disabled. */
  state?: ListBoxItemRenderProps;
}

/** Connects an option with the mark inside. */
const ListBoxItemContext = createContext<ListBoxItemContext>({});

/** The functions that give the class of each part. */
type ListBoxItemSlots = ReturnType<typeof listboxItemVariants>;
const SLOTS: Record<string, ListBoxItemSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (variant: ListBoxItemVariants["variant"]): ListBoxItemSlots =>
  (SLOTS[variant ?? "default"] ??= listboxItemVariants({ variant }));
/** The classes for the mark, `undefined` outside of an option. */
const slotsOf = (context: ListBoxItemContext): ListBoxItemSlots | undefined =>
  context.state ? slotsFor(context.variant) : undefined;

/** Props of one option: its key, its words, and whether it can be chosen. */
interface ListBoxItemRootProps<T = object> extends ListBoxItemPrimitiveProps<T>, ListBoxItemVariants {}

/** One option of a list. It can be chosen, do something, or lead to a page. */
const ListBoxItemRoot = <T extends object = object>(props: ListBoxItemRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as ListBoxItemRootProps, ["children", "class", "variant"]);
  /** Our class and the one of the app, which may depend on the state of the option. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsFor(local.variant).item()) as
      string | ((v: ListBoxItemRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: ListBoxItemRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <ListBoxItemPrimitive
      class={cls as never}
      data-slot="list-box-item"
      {...(rest as ListBoxItemPrimitiveProps)}
    >
      {(values: ListBoxItemRenderProps) => {
        const context = {
          /** Read by the mark when asked, so a live prop changes it in place. */
          get variant() {
            return local.variant;
          },
          state: values,
        };
        return (
          <Provider token={ListBoxItemContext} value={context}>
            {renderChildren(local.children, values)}
          </Provider>
        );
      }}
    </ListBoxItemPrimitive>
  );
};

/** Props of our own for the mark of a chosen option. */
interface ListBoxItemIndicatorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A mark of yours, or a function that gets the state of the option. @default a check */
  children?: Content | ((props: ListBoxItemRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the mark, together with everything a `span` takes. */
type ListBoxItemIndicatorSpanProps = ListBoxItemIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof ListBoxItemIndicatorProps>;

/** The mark of a chosen option. Its place stays free while the option is not chosen. */
const ListBoxItemIndicator = (props: ListBoxItemIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ListBoxItemContext);
  /** Whether the option is chosen now. Outside of an option it never is. */
  const isSelected = (): boolean => context.state?.isSelected() ?? false;

  /** What stands in the mark: something of the app, or our check. */
  const content = () => {
    if (typeof local.children === "function" && !isSlot(local.children)) {
      const draw = local.children as (v: ListBoxItemRenderProps) => Content;
      return draw(context.state ?? ({} as ListBoxItemRenderProps));
    }
    if (local.children) return local.children as Content;
    // The check is drawn by moving the start of its line.
    return (
      <Icon
        icon={Check}
        data-slot="list-box-item-indicator--checkmark"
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
      data-slot="list-box-item-indicator"
      data-visible={isSelected() || undefined}
      {...rest}
    >
      {content()}
    </dom.span>
  );
};

/**
 * An option with its mark, as Select, ComboBox and their relatives draw it. Plain text children also name the
 * option for typing ahead. Text that changes goes on changing.
 */
const ListBoxItemWithIndicator = <T extends object = object>(props: ListBoxItemRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as ListBoxItemRootProps, ["children", "textValue"]);
  const children = local.children as unknown;
  let content = children;
  let derive = false;
  let first: string | undefined;
  if (isSlot(children) && local.textValue === undefined) {
    // Decided once. Text goes on changing, anything else is drawn as it came: asked again it would be made twice.
    const value = untrack(children as () => unknown);
    const text = slotText(value);
    if (typeof text === "string" || typeof text === "number") {
      derive = true;
      first = String(text);
      // On the server the first answer is the child: a second one would be written into the page twice.
      if (typeof document === "undefined") content = value;
    } else content = value;
  }
  /** The text for typing ahead, from the children. Asked again for every list that is made. */
  const textOfChildren = (): string | undefined => {
    if (!derive) return staticTextValue(children);
    return typeof document === "undefined" ? first : slotTextValue(children);
  };
  return (
    <ListBoxItemRoot {...(rest as ListBoxItemRootProps)} textValue={local.textValue ?? textOfChildren()}>
      {content as Content}
      <ListBoxItemIndicator />
    </ListBoxItemRoot>
  );
};

/** The text of children that can change, read without waiting for a change. */
function slotTextValue(children: unknown): string | undefined {
  const text = slotText(untrack(children as () => unknown));
  return typeof text === "string" || typeof text === "number" ? String(text) : undefined;
}

/** The text of children that stay as they are, `undefined` when they are not plain text. */
function staticTextValue(children: unknown): string | undefined {
  return typeof children === "string" || typeof children === "number" ? String(children) : undefined;
}

export { ListBoxItemRoot, ListBoxItemIndicator, ListBoxItemWithIndicator };

export type { ListBoxItemRootProps, ListBoxItemIndicatorProps, ListBoxItemIndicatorSpanProps };
