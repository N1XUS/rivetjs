// Ported from HeroUI v3.2.6 packages/react/src/components/checkbox/checkbox.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  CheckboxButton as CheckboxButtonPrimitive,
  CheckboxField as CheckboxFieldPrimitive,
  CheckboxFieldContext,
  CheckboxGroupStateContext,
} from "@rivetjs/cdk/checkbox";
import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { FormValidationContext } from "@rivetjs/cdk/form";
import type {
  CheckboxButtonProps as CheckboxButtonPrimitiveProps,
  CheckboxButtonRenderProps,
  CheckboxFieldProps as CheckboxFieldPrimitiveProps,
  CheckboxFieldRenderProps,
} from "@rivetjs/cdk/checkbox";
import { LabelContext } from "@rivetjs/cdk/label";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { CheckboxVariants } from "../../../styles/src/components/checkbox/index.ts";
import { checkboxVariants } from "../../../styles/src/components/checkbox/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { CheckboxGroupContext } from "../checkbox-group/context.ts";
import { nativeProps } from "../../utils/native.ts";
import { BoxMark, CheckMark } from "./check-mark.tsx";
import { DEV } from "#dev";

const LABEL_SPAN_CONTEXT = { elementType: "span" as const };

/** What the root shares with the parts inside. Empty for parts that stand outside of a `Checkbox`. */
interface CheckboxContext {
  /** Set inside of a `Checkbox`: parts outside of one take only the classes of the app. */
  inCheckbox?: true;
  /** The colour of the box: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: CheckboxVariants["variant"];
  /** What the checkbox knows of itself, such as ticked or disabled, for a mark that draws itself from it. */
  state?: CheckboxFieldRenderProps;
  /** Only in plain HTML: the attributes of the input. */
  native?: NativeCheckbox;
}

/** The attributes of the input in plain HTML. They never change: the browser keeps whether it is ticked. */
interface NativeCheckbox {
  /** Ticked when the page comes. */
  checked?: true;
  /** Cannot be ticked, and the form leaves it out. */
  disabled?: true;
  /** The name under which the form sends it. */
  name?: string;
  /** What the form sends when it is ticked. */
  value?: string;
  /** The id of the input, for a label outside. */
  id?: string;
  /** Any `aria-*` attribute the app wrote. */
  [aria: `aria-${string}`]: unknown;
}

/** Connects the root with the box and the mark inside. */
const CheckboxContext = createContext<CheckboxContext>({});

/** The functions that give the class of each part. */
type CheckboxSlots = ReturnType<typeof checkboxVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, CheckboxSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (variant: CheckboxVariants["variant"]): CheckboxSlots =>
  (SLOTS[String(variant)] ??= checkboxVariants({ variant }));

/** Gives a part its classes, or `undefined` when it stands outside of a `Checkbox`. */
const slotsOf = (context: CheckboxContext): CheckboxSlots | undefined =>
  context.inCheckbox ? slotsFor(context.variant) : undefined;

// The browser can do a checkbox alone: `:checked` and `:hover` give the look, the label and Space turn it. The build marks the places
// where nothing else sees or changes the state (`$native`). There the parts are plain HTML, and the page needs no script for them.
// @rivet-native CheckboxRoot(children,class,variant,label,defaultSelected,isDisabled,name,value,id) CheckboxContent(children,class) CheckboxControl(children,class) CheckboxIndicator(class)
const NATIVE_ROOT = new Set([
  "children",
  "class",
  "variant",
  "label",
  "defaultSelected",
  "isDisabled",
  "name",
  "value",
  "id",
]);

/** The input for plain HTML, or `null` when this checkbox needs its script: a live prop, or a group or form around it. */
const nativeCheckbox = (props: CheckboxRootProps): NativeCheckbox | null => {
  if (!nativeProps(props, NATIVE_ROOT)) return null;
  if (
    useContext(CheckboxFieldContext) ||
    useContext(CheckboxGroupStateContext) ||
    useContext(FormValidationContext) !== undefined
  )
    return null;
  const native: NativeCheckbox = {};
  for (const key in props)
    if (key.startsWith("aria-"))
      (native as Record<string, unknown>)[key] = (props as Record<string, unknown>)[key];
  if (props.defaultSelected) native.checked = true;
  if (props.isDisabled) native.disabled = true;
  if (props.name !== undefined) native.name = props.name;
  if (props.value !== undefined) native.value = props.value as string;
  if (props.id !== undefined) native.id = props.id;
  return native;
};

/** Props of the whole checkbox: whether it is ticked, its words, and what the form gets. */
interface CheckboxRootProps extends CheckboxFieldPrimitiveProps, CheckboxVariants {
  /** The words beside the box. Only without `children`, when box and mark are drawn too. */
  label?: Content;
  /** A line of help under the words. Only without `children`. */
  description?: Content;

  /** The name under which the form sends it. */
  name?: string;
}

/** A box to tick, with its words and its help. In a `CheckboxGroup` the group keeps what is ticked. */
const CheckboxRoot = (props: CheckboxRootProps): JSX.Element => {
  const native = nativeCheckbox(props);
  if (native) {
    const variant = props.variant ?? useContext(CheckboxGroupContext).variant;
    const contextValue: CheckboxContext = { inCheckbox: true, variant, native };
    const data: Record<string, unknown> = {};
    for (const key in props) if (key.startsWith("data-")) data[key] = (props as Record<string, unknown>)[key];
    return (
      <div
        {...data}
        data-slot="checkbox"
        class={composeTwRenderProps(props.class as never, slotsFor(variant).base()) as string}
        data-disabled={native.disabled}
        data-native=""
      >
        <Provider token={CheckboxContext} value={contextValue}>
          {props.children === undefined ? (
            <CheckboxContent>
              <CheckboxControl>
                <CheckboxIndicator />
              </CheckboxControl>
              {props.label}
            </CheckboxContent>
          ) : (
            (props.children as Content)
          )}
        </Provider>
      </div>
    );
  }
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "label",
    "variant",
    "isSelected",
    "isIndeterminate",
    "isDisabled",
    "$native" as never,
  ]);
  if (DEV && local.children !== undefined) DEV.shorthandIgnored("Checkbox", local, ["label", "description"]);
  const checkboxGroupContext = useContext(CheckboxGroupContext);
  /** The look of the box: its own, else the one of the group. */
  const variantOf = () => local.variant ?? checkboxGroupContext.variant;
  const live = hasLiveProp(local, ["class", "variant"]) || hasLiveProp(checkboxGroupContext, ["variant"]);
  /** The class of the checkbox, ours and the app's together. */
  const classOf = (): string | ((values: CheckboxFieldRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(variantOf()).base());
  const cls = live ? (values: CheckboxFieldRenderProps) => renderClass(classOf(), values) : classOf();

  return (
    <CheckboxFieldPrimitive
      data-slot="checkbox"
      {...(rest as object)}
      class={cls as never}
      isDisabled={local.isDisabled as never}
      isIndeterminate={local.isIndeterminate as never}
      isSelected={local.isSelected as never}
    >
      {(state: CheckboxFieldRenderProps) => {
        const contextValue: CheckboxContext = live
          ? {
              inCheckbox: true,
              /** Read by the parts when asked, so a live prop changes them in place. */
              get variant() {
                return variantOf();
              },
              state,
            }
          : { inCheckbox: true, variant: variantOf(), state };
        return (
          <Provider token={CheckboxContext} value={contextValue}>
            {local.children === undefined ? (
              <>
                <CheckboxContent>
                  <CheckboxControl>
                    <CheckboxIndicator />
                  </CheckboxControl>
                  {local.label}
                </CheckboxContent>
                {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
              </>
            ) : (
              renderChildren(local.children, state)
            )}
          </Provider>
        );
      }}
    </CheckboxFieldPrimitive>
  );
};

/** Props of the label that is pressed: the box and the words stand in it. */
interface CheckboxContentProps extends CheckboxButtonPrimitiveProps {}

/** The label with the input, the box and the words. Help and error stand after it, not in it. */
const CheckboxContent = (props: CheckboxContentProps): JSX.Element => {
  const context = useContext(CheckboxContext);
  const native = context.native;
  if (native) {
    return (
      <label
        data-slot="checkbox-content"
        class={composeTwRenderProps(props.class as never, slotsOf(context)?.content()) as string}
        data-disabled={native.disabled}
        data-nc=""
      >
        <span style={visuallyHidden}>
          <input {...native} type="checkbox" />
        </span>
        <Provider token={LabelContext} value={LABEL_SPAN_CONTEXT}>
          {props.children as Content}
        </Provider>
      </label>
    );
  }
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: CheckboxButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.content());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"])
      ? (values: CheckboxButtonRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <CheckboxButtonPrimitive data-slot="checkbox-content" {...(rest as object)} class={cls as never}>
      {(state: CheckboxButtonRenderProps) => (
        <Provider token={LabelContext} value={LABEL_SPAN_CONTEXT}>
          {renderChildren(local.children, state)}
        </Provider>
      )}
    </CheckboxButtonPrimitive>
  );
};

/** Props of our own for the box. */
interface CheckboxControlProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The mark, as a rule a `Checkbox.Indicator`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the box, together with everything a `span` takes. */
type CheckboxControlSpanProps = CheckboxControlProps &
  Omit<JSX.IntrinsicElements["span"], keyof CheckboxControlProps>;

/** The box in which the mark stands. */
const CheckboxControl = <E extends keyof JSX.IntrinsicElements = "span">(
  props: CheckboxControlProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as CheckboxControlSpanProps, ["children", "class"]);
  const context = useContext(CheckboxContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.control, local.class)}
      data-slot="checkbox-control"
      {...rest}
    >
      {local.children}
    </dom.span>
  );
};

/** Props of our own for the mark. */
interface CheckboxIndicatorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A mark of yours. A function gets the state of the checkbox. @default a tick, or a line when only some are ticked */
  children?: Content | ((props: CheckboxFieldRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the mark, together with everything a `span` takes. */
type CheckboxIndicatorSpanProps = CheckboxIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof CheckboxIndicatorProps>;

// No choice of the element here: TypeScript cannot join a function child with it (TS2322).
/** The mark in the box. Hidden from screen readers, which hear the state of the input. */
const CheckboxIndicator = (props: CheckboxIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CheckboxContext);
  const state = context.state;
  // In plain HTML the stylesheet draws the mark from `:checked`.
  if (context.native && local.children === undefined)
    return (
      <dom.span
        aria-hidden="true"
        class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
        data-slot="checkbox-indicator"
        {...rest}
      >
        <CheckMark slot={() => "checkbox-default-indicator--checkmark"} />
      </dom.span>
    );

  /** Whether the box is ticked. Outside of a `Checkbox` it never is. */
  const isSelected = () => !!state?.isSelected();
  /** Whether only some of what it stands for is ticked. */
  const isIndeterminate = () => !!state?.isIndeterminate();

  /** The mark of the app, what its function gives for this state, or our own drawing. */
  const content = () => {
    if (typeof local.children === "function" && !isSlot(local.children))
      return (local.children as (v: CheckboxFieldRenderProps) => Content)(
        state ?? ({} as CheckboxFieldRenderProps),
      );
    if (local.children !== undefined) return local.children as Content;
    return <BoxMark isSelected={isSelected} isIndeterminate={isIndeterminate} />;
  };

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      data-slot="checkbox-indicator"
      {...rest}
    >
      {content()}
    </dom.span>
  );
};

export { CheckboxRoot, CheckboxContent, CheckboxControl, CheckboxIndicator, CheckboxContext };
export type {
  CheckboxRootProps,
  CheckboxContentProps,
  CheckboxControlProps,
  CheckboxIndicatorProps,
  CheckboxFieldRenderProps,
  CheckboxButtonRenderProps,
};
export type { CheckboxControlSpanProps, CheckboxIndicatorSpanProps };
