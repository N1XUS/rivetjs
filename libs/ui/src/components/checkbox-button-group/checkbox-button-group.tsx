import {
  CheckboxButton as CheckboxButtonPrimitive,
  CheckboxField as CheckboxFieldPrimitive,
  CheckboxGroup as CheckboxGroupPrimitive,
} from "@rivetjs/cdk/checkbox";
import type {
  CheckboxButtonRenderProps,
  CheckboxFieldProps as CheckboxFieldPrimitiveProps,
  CheckboxGroupProps as CheckboxGroupPrimitiveProps,
  CheckboxGroupRenderProps,
} from "@rivetjs/cdk/checkbox";
import { LabelContext } from "@rivetjs/cdk/label";
import { createContext, useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { CheckboxButtonGroupVariants } from "../../../styles/src/components/checkbox-button-group/index.ts";
import { checkboxButtonGroupVariants } from "../../../styles/src/components/checkbox-button-group/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";
import { CheckMark } from "../checkbox/check-mark.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { LabelRoot } from "../label/label.tsx";
import { DEV } from "#dev";

const LABEL_SPAN_CONTEXT = { elementType: "span" as const };

/**
 * What the root shares with the cards inside. Empty for parts that stand outside of a `CheckboxButtonGroup`.
 */
interface CheckboxButtonGroupContext {
  /** Set inside of a `CheckboxButtonGroup`, so a part can tell that it has a group around it. */
  inGroup?: true;
  /** How the cards stand: side by side, or as rows over the full width. */
  layout?: CheckboxButtonGroupVariants["layout"];
}

/** Connects the root with the cards inside. */
const CheckboxButtonGroupContext = createContext<CheckboxButtonGroupContext>({});

/** Hands the state of a card to its corner mark, which may draw itself from it. */
const CheckboxButtonGroupItemContext = createContext<{
  /** What the card knows of itself: chosen, pressed, under the pointer, in focus. */
  state?: CheckboxButtonRenderProps;
}>({});

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof checkboxButtonGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, Slots> = {};
/** Gives the classes of all parts for a `layout`, and makes them the first time it is asked. */
const slotsFor = (layout: CheckboxButtonGroupVariants["layout"]): Slots =>
  (SLOTS[String(layout)] ??= checkboxButtonGroupVariants({ layout }));
/** Gives a part its classes. Outside of a group they are the ones of the default layout. */
const slotsOf = (context: CheckboxButtonGroupContext): Slots => slotsFor(context.layout);

/** One card as data, for `items` of the group. */
interface CheckboxButtonGroupItemData {
  /**
   * Which choice this card is: stands in the value of the group while it is chosen, also what the form sends.
   */
  value: string;
  /** The main words of the card, which also name its checkbox for screen readers. */
  label: Content;
  /** A line of help under the words of the card. */
  description?: Content;
  /** An icon before the words, on a small tile, such as `<Icon icon={Cloud} />`. */
  icon?: Content;
  /** This card cannot be chosen, the others still can. */
  isDisabled?: boolean;
}

/** Props of the whole group: which cards it has, what is chosen, and what happens on a change. */
interface CheckboxButtonGroupRootProps extends CheckboxGroupPrimitiveProps, CheckboxButtonGroupVariants {
  /**
   * How the cards stand: `inline` = equal columns side by side for short choices, `block` = rows over the
   * full width.
   * @default "inline"
   */
  layout?: CheckboxButtonGroupVariants["layout"];
  /** The words over the group. Only without `children`. */
  label?: Content;
  /** A line of help under the words of the group. Only without `children`. */
  description?: Content;
  /** What a person reads under the cards while the group is invalid. Only without `children`. */
  errorMessage?: FieldErrorRootProps["children"];
  /**
   * The cards as data: corner mark, icon, words and help. Cards come and go with the data, told apart by
   * `value`. Ignored when there are `children`.
   */
  items?: readonly CheckboxButtonGroupItemData[];
}

/** The whole group. Any number of cards can be chosen, each with Tab and Space. */
const CheckboxButtonGroupRoot = (props: CheckboxButtonGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "items",
    "label",
    "layout",
  ]);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("CheckboxButtonGroup", local, ["label", "description", "errorMessage", "items"]);
  const contextValue: CheckboxButtonGroupContext = hasLiveProp(local, ["layout"])
    ? {
        inGroup: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get layout() {
          return local.layout;
        },
      }
    : { inGroup: true, layout: local.layout };
  /** The class of the group, ours and the app's together. */
  const classOf = (): string | ((values: CheckboxGroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.layout).base());
  const cls = hasLiveProp(local, ["class", "layout"])
    ? (values: CheckboxGroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  const shorthand = local.children === undefined;
  // A function: JSX makes its elements at once, and the cards need the provider around them.
  /** The group with its cards, made inside the provider. */
  const content = () => (
    <CheckboxGroupPrimitive
      data-slot="checkbox-button-group"
      {...(rest as Omit<CheckboxGroupPrimitiveProps, "children" | "class">)}
      class={cls as never}
    >
      {shorthand ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          <For each={() => local.items ?? []} by={(item: CheckboxButtonGroupItemData) => item.value}>
            {(item: () => CheckboxButtonGroupItemData) => (
              <CheckboxButtonGroupItem value={item().value} isDisabled={item().isDisabled}>
                <CheckboxButtonGroupIndicator />
                {item().icon !== undefined && (
                  <CheckboxButtonGroupItemIcon>{item().icon}</CheckboxButtonGroupItemIcon>
                )}
                <CheckboxButtonGroupItemContent>
                  <LabelRoot>{item().label}</LabelRoot>
                  {item().description !== undefined && (
                    <DescriptionRoot>{item().description}</DescriptionRoot>
                  )}
                </CheckboxButtonGroupItemContent>
              </CheckboxButtonGroupItem>
            )}
          </For>
          {local.errorMessage !== undefined && <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>}
        </>
      ) : (
        (local.children as Content)
      )}
    </CheckboxGroupPrimitive>
  );
  return (
    <Provider token={CheckboxButtonGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of one card: which choice it is, and what stands in it. */
interface CheckboxButtonGroupItemProps extends Omit<
  CheckboxFieldPrimitiveProps,
  "children" | "class" | "value"
> {
  /**
   * Which choice this card is: stands in the value of the group while it is chosen, also what the form sends.
   */
  value: string;
  /**
   * What stands in the card: `Indicator`, `ItemIcon`, `ItemContent`, or a function that gets the state of the
   * card and returns them.
   */
  children?: Content | ((values: CheckboxButtonRenderProps) => Content);
  /** Added to our classes of the card, and wins over them. A function gets the state of the card. */
  class?: string | ((values: CheckboxButtonRenderProps) => string);
  /** Added to our classes of the box around the card, which holds the place in the group. */
  fieldClass?: string;
}

/** One card. All of it can be pressed, and a hidden checkbox in it is what the form sends. */
const CheckboxButtonGroupItem = (props: CheckboxButtonGroupItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fieldClass"]);
  const context = useContext(CheckboxButtonGroupContext);
  /** The class of the card, ours and the app's together. */
  const classOf = (): string | ((values: CheckboxButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context).item());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["layout"])
      ? (values: CheckboxButtonRenderProps) => renderClass(classOf(), values)
      : classOf();
  const children = local.children;

  return (
    <CheckboxFieldPrimitive
      data-slot="checkbox-button-group-field"
      {...(rest as CheckboxFieldPrimitiveProps)}
      class={composeSlotClassName(slotsOf(context).field, local.fieldClass)}
    >
      <CheckboxButtonPrimitive data-slot="checkbox-button-group-item" class={cls as never}>
        {(state: CheckboxButtonRenderProps) => (
          <Provider token={CheckboxButtonGroupItemContext} value={{ state }}>
            <Provider token={LabelContext} value={LABEL_SPAN_CONTEXT}>
              {renderChildren(children, state)}
            </Provider>
          </Provider>
        )}
      </CheckboxButtonPrimitive>
    </CheckboxFieldPrimitive>
  );
};

/** Props of our own for the mark in the corner of a card. */
interface CheckboxButtonGroupIndicatorProps {
  /** A mark of yours in place of ours. A function gets the state of the card. @default a box with a tick */
  children?: Content | ((values: CheckboxButtonRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the corner mark, together with everything a `span` takes. */
type CheckboxButtonGroupIndicatorSpanProps = CheckboxButtonGroupIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof CheckboxButtonGroupIndicatorProps>;

/** The mark in the corner that shows whether the card is chosen. Leave it out for cards without a mark. */
const CheckboxButtonGroupIndicator = (props: CheckboxButtonGroupIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CheckboxButtonGroupContext);
  const item = useContext(CheckboxButtonGroupItemContext);
  const children = local.children;
  /** The mark of the app, or what its function gives for the state of the card. */
  const content = () =>
    typeof children === "function" && !isSlot(children)
      ? (children as (v: CheckboxButtonRenderProps) => Content)(
          item.state ?? ({} as CheckboxButtonRenderProps),
        )
      : (children as Content);

  return (
    <dom.span
      aria-hidden="true"
      {...(rest as {})}
      class={composeSlotClassName(slotsOf(context).indicator, local.class)}
      data-slot="checkbox-button-group-indicator"
      data-custom={children != null || undefined}
    >
      {children != null ? (
        content()
      ) : (
        <CheckMark
          slot={() => "checkbox-button-group-default-indicator"}
          state={() => (item.state?.isSelected() ? "on" : "off")}
        />
      )}
    </dom.span>
  );
};

/** Props of our own for the icon and the words of a card. */
interface CheckboxButtonGroupPartProps {
  /** What stands in this part: an icon in `ItemIcon`, `Label` and `Description` in `ItemContent`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the icon or the words, together with everything a `span` takes. */
type CheckboxButtonGroupPartSpanProps = CheckboxButtonGroupPartProps &
  Omit<JSX.IntrinsicElements["span"], keyof CheckboxButtonGroupPartProps>;

/** The words of the card: its `Label`, and a `Description` under it. */
const CheckboxButtonGroupItemContent = (props: CheckboxButtonGroupPartSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CheckboxButtonGroupContext);
  return (
    <dom.span
      {...(rest as {})}
      class={composeSlotClassName(slotsOf(context).itemContent, local.class)}
      data-slot="checkbox-button-group-item-content"
    >
      {local.children}
    </dom.span>
  );
};

/** The small tile for an icon before the words. Screen readers skip it. */
const CheckboxButtonGroupItemIcon = (props: CheckboxButtonGroupPartSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CheckboxButtonGroupContext);
  return (
    <dom.span
      aria-hidden="true"
      {...(rest as {})}
      class={composeSlotClassName(slotsOf(context).itemIcon, local.class)}
      data-slot="checkbox-button-group-item-icon"
    >
      {local.children}
    </dom.span>
  );
};

export {
  CheckboxButtonGroupRoot,
  CheckboxButtonGroupItem,
  CheckboxButtonGroupIndicator,
  CheckboxButtonGroupItemContent,
  CheckboxButtonGroupItemIcon,
  CheckboxButtonGroupContext,
  CheckboxButtonGroupItemContext,
};
export type {
  CheckboxButtonGroupItemData,
  CheckboxButtonGroupRootProps,
  CheckboxButtonGroupItemProps,
  CheckboxButtonGroupIndicatorProps,
  CheckboxButtonGroupIndicatorSpanProps,
  CheckboxButtonGroupPartProps,
  CheckboxButtonGroupPartSpanProps,
  CheckboxButtonRenderProps as CheckboxButtonGroupItemRenderProps,
};
