import {
  RadioButton as RadioButtonPrimitive,
  RadioField as RadioFieldPrimitive,
  RadioGroup as RadioGroupPrimitive,
} from "@rivetjs/cdk/radio-group";
import type {
  RadioButtonRenderProps,
  RadioFieldProps as RadioFieldPrimitiveProps,
  RadioGroupPartsProps as RadioGroupPrimitiveProps,
  RadioGroupRenderProps,
} from "@rivetjs/cdk/radio-group";
import { LabelContext } from "@rivetjs/cdk/label";
import { createContext, useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { RadioButtonGroupVariants } from "../../../styles/src/components/radio-button-group/index.ts";
import { radioButtonGroupVariants } from "../../../styles/src/components/radio-button-group/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { LabelRoot } from "../label/label.tsx";
import { radioMotion } from "../radio-group/radio-motion.ts";
import { DEV } from "#dev";

const LABEL_SPAN_CONTEXT = { elementType: "span" as const };

/** What the root shares with the cards inside. Empty for parts that stand outside of a `RadioButtonGroup`. */
interface RadioButtonGroupContext {
  /** Set inside of a `RadioButtonGroup`, so a part can tell that it has a group around it. */
  inGroup?: true;
  /** How the cards stand: side by side, or as rows over the full width. */
  layout?: RadioButtonGroupVariants["layout"];
}

/** Connects the root with the cards inside. */
const RadioButtonGroupContext = createContext<RadioButtonGroupContext>({});

/** Hands the state of a card to its corner mark, which may draw itself from it. */
const RadioButtonGroupItemContext = createContext<{
  /** What the card knows of itself: chosen, pressed, under the pointer, in focus. */
  state?: RadioButtonRenderProps;
}>({});

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof radioButtonGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, Slots> = {};
/** Gives the classes of all parts for a `layout`, and makes them the first time it is asked. */
const slotsFor = (layout: RadioButtonGroupVariants["layout"]): Slots =>
  (SLOTS[String(layout)] ??= radioButtonGroupVariants({ layout }));
/** Gives a part its classes. Outside of a group they are the ones of the default layout. */
const slotsOf = (context: RadioButtonGroupContext): Slots => slotsFor(context.layout);

/** One card as data, for `items` of the group. */
interface RadioButtonGroupItemData {
  /** Which choice this card is: the value of the group once it is chosen, also what the form sends. */
  value: string;
  /** The main words of the card, which also name its radio button for screen readers. */
  label: Content;
  /** A line of help under the words of the card. */
  description?: Content;
  /** An icon before the words, on a small tile, such as `<Icon icon={Cloud} />`. */
  icon?: Content;
  /** This card cannot be chosen, the others still can. */
  isDisabled?: boolean;
}

/** Props of the whole group: which cards it has, what is chosen, and what happens on a change. */
interface RadioButtonGroupRootProps extends RadioGroupPrimitiveProps, RadioButtonGroupVariants {
  /**
   * How the cards stand: `inline` = equal columns side by side for short choices, `block` = rows over the
   * full width.
   * @default "inline"
   */
  layout?: RadioButtonGroupVariants["layout"];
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
  items?: readonly RadioButtonGroupItemData[];
}

/** The whole group. One card is chosen at a time, and the arrow keys move the choice. */
const RadioButtonGroupRoot = (props: RadioButtonGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "items",
    "label",
    "layout",
    "onChange",
    "ref",
  ]);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("RadioButtonGroup", local, ["label", "description", "errorMessage", "items"]);
  const contextValue: RadioButtonGroupContext = hasLiveProp(local, ["layout"])
    ? {
        inGroup: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get layout() {
          return local.layout;
        },
      }
    : { inGroup: true, layout: local.layout };
  /** The class of the group, ours and the app's together. */
  const classOf = (): string | ((values: RadioGroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.layout).base());
  const cls = hasLiveProp(local, ["class", "layout"])
    ? (values: RadioGroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  const shorthand = local.children === undefined;
  const motion = radioMotion(local, { ring: "radio-button-group__ring" });
  // A function: JSX makes its elements at once, and the cards need the provider around them.
  /** The group with its cards, made inside the provider. */
  const content = () => (
    <RadioGroupPrimitive
      data-slot="radio-button-group"
      {...(rest as Omit<RadioGroupPrimitiveProps, "children" | "class">)}
      class={cls as never}
      ref={motion.ref as never}
      onChange={motion.onChange}
    >
      {shorthand ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          <For each={() => local.items ?? []} by={(item: RadioButtonGroupItemData) => item.value}>
            {(item: () => RadioButtonGroupItemData) => (
              <RadioButtonGroupItem value={item().value} isDisabled={item().isDisabled}>
                <RadioButtonGroupIndicator />
                {item().icon !== undefined && (
                  <RadioButtonGroupItemIcon>{item().icon}</RadioButtonGroupItemIcon>
                )}
                <RadioButtonGroupItemContent>
                  <LabelRoot>{item().label}</LabelRoot>
                  {item().description !== undefined && (
                    <DescriptionRoot>{item().description}</DescriptionRoot>
                  )}
                </RadioButtonGroupItemContent>
              </RadioButtonGroupItem>
            )}
          </For>
          {local.errorMessage !== undefined && <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>}
        </>
      ) : (
        (local.children as Content)
      )}
    </RadioGroupPrimitive>
  );
  return (
    <Provider token={RadioButtonGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of one card: which choice it is, and what stands in it. */
interface RadioButtonGroupItemProps extends Omit<RadioFieldPrimitiveProps, "children" | "class"> {
  /**
   * What stands in the card: `Indicator`, `ItemIcon`, `ItemContent`, or a function that gets the state of the
   * card and returns them.
   */
  children?: Content | ((values: RadioButtonRenderProps) => Content);
  /** Added to our classes of the card, and wins over them. A function gets the state of the card. */
  class?: string | ((values: RadioButtonRenderProps) => string);
  /** Added to our classes of the box around the card, which holds the place in the group. */
  fieldClass?: string;
}

/** One card. All of it can be pressed, and a hidden radio button in it is what the form sends. */
const RadioButtonGroupItem = (props: RadioButtonGroupItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fieldClass"]);
  const context = useContext(RadioButtonGroupContext);
  /** The class of the card, ours and the app's together. */
  const classOf = (): string | ((values: RadioButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context).item());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["layout"])
      ? (values: RadioButtonRenderProps) => renderClass(classOf(), values)
      : classOf();
  const children = local.children;

  return (
    <RadioFieldPrimitive
      data-slot="radio-button-group-field"
      {...(rest as RadioFieldPrimitiveProps)}
      class={composeSlotClassName(slotsOf(context).field, local.fieldClass)}
    >
      <RadioButtonPrimitive data-slot="radio-button-group-item" data-radio-card="" class={cls as never}>
        {(state: RadioButtonRenderProps) => (
          <Provider token={RadioButtonGroupItemContext} value={{ state }}>
            <Provider token={LabelContext} value={LABEL_SPAN_CONTEXT}>
              {renderChildren(children, state)}
            </Provider>
          </Provider>
        )}
      </RadioButtonPrimitive>
    </RadioFieldPrimitive>
  );
};

/** Props of our own for the mark in the corner of a card. */
interface RadioButtonGroupIndicatorProps {
  /** A mark of yours in place of ours. A function gets the state of the card. @default a dot in a ring */
  children?: Content | ((values: RadioButtonRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the corner mark, together with everything a `span` takes. */
type RadioButtonGroupIndicatorSpanProps = RadioButtonGroupIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof RadioButtonGroupIndicatorProps>;

/** The mark in the corner that shows whether the card is chosen. Leave it out for cards without a mark. */
const RadioButtonGroupIndicator = (props: RadioButtonGroupIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RadioButtonGroupContext);
  const item = useContext(RadioButtonGroupItemContext);
  const children = local.children;
  /** The mark of the app, or what its function gives for the state of the card. */
  const content = () =>
    typeof children === "function" && !isSlot(children)
      ? (children as (v: RadioButtonRenderProps) => Content)(item.state ?? ({} as RadioButtonRenderProps))
      : (children as Content);

  return (
    <dom.span
      aria-hidden="true"
      {...(rest as {})}
      class={composeSlotClassName(slotsOf(context).indicator, local.class)}
      data-slot="radio-button-group-indicator"
      data-custom={children != null || undefined}
    >
      {children != null ? content() : <span class="radio-button-group__dot" data-radio-dot="" />}
    </dom.span>
  );
};

/** Props of our own for the icon and the words of a card. */
interface RadioButtonGroupPartProps {
  /** What stands in this part: an icon in `ItemIcon`, `Label` and `Description` in `ItemContent`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the icon or the words, together with everything a `span` takes. */
type RadioButtonGroupPartSpanProps = RadioButtonGroupPartProps &
  Omit<JSX.IntrinsicElements["span"], keyof RadioButtonGroupPartProps>;

/** The words of the card: its `Label`, and a `Description` under it. */
const RadioButtonGroupItemContent = (props: RadioButtonGroupPartSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RadioButtonGroupContext);
  return (
    <dom.span
      {...(rest as {})}
      class={composeSlotClassName(slotsOf(context).itemContent, local.class)}
      data-slot="radio-button-group-item-content"
    >
      {local.children}
    </dom.span>
  );
};

/** The small tile for an icon before the words. Screen readers skip it. */
const RadioButtonGroupItemIcon = (props: RadioButtonGroupPartSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RadioButtonGroupContext);
  return (
    <dom.span
      aria-hidden="true"
      {...(rest as {})}
      class={composeSlotClassName(slotsOf(context).itemIcon, local.class)}
      data-slot="radio-button-group-item-icon"
    >
      {local.children}
    </dom.span>
  );
};

export {
  RadioButtonGroupRoot,
  RadioButtonGroupItem,
  RadioButtonGroupIndicator,
  RadioButtonGroupItemContent,
  RadioButtonGroupItemIcon,
  RadioButtonGroupContext,
  RadioButtonGroupItemContext,
};
export type {
  RadioButtonGroupItemData,
  RadioButtonGroupRootProps,
  RadioButtonGroupItemProps,
  RadioButtonGroupIndicatorProps,
  RadioButtonGroupIndicatorSpanProps,
  RadioButtonGroupPartProps,
  RadioButtonGroupPartSpanProps,
  RadioButtonRenderProps as RadioButtonGroupItemRenderProps,
};
