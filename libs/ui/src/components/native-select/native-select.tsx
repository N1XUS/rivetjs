import {
  NativeSelect as NativeSelectPrimitive,
  NativeSelectOptGroup as OptGroupPrimitive,
  NativeSelectOption as OptionPrimitive,
} from "@rivetjs/cdk/native-select";
import type {
  InputRenderProps,
  NativeSelectOptGroupProps as OptGroupPrimitiveProps,
  NativeSelectOptionProps as OptionPrimitiveProps,
  NativeSelectProps as NativeSelectPrimitiveProps,
} from "@rivetjs/cdk/native-select";
import { TextField as TextFieldPrimitive } from "@rivetjs/cdk/text-field";
import type {
  TextFieldProps as TextFieldPrimitiveProps,
  TextFieldRenderProps,
} from "@rivetjs/cdk/text-field";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { NativeSelectVariants } from "../../../styles/src/components/native-select/index.ts";
import { nativeSelectVariants } from "../../../styles/src/components/native-select/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { LabelRoot } from "../label/label.tsx";
import { DEV } from "#dev";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `NativeSelect`. */
interface NativeSelectContext {
  /** Set inside of a `NativeSelect`, so a part can tell that it has a field around it. */
  inNativeSelect?: true;
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: NativeSelectVariants["variant"];
  /** The field takes the whole width of its parent. */
  fullWidth?: NativeSelectVariants["fullWidth"];
}

/** Connects the root with the trigger, the arrow and the options inside. */
const NativeSelectContext = createContext<NativeSelectContext>({});

/** The functions that give the class of each part. */
type NativeSelectSlots = ReturnType<typeof nativeSelectVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, NativeSelectSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (
  variant: NativeSelectVariants["variant"],
  fullWidth: NativeSelectVariants["fullWidth"],
): NativeSelectSlots => (SLOTS[`${variant}|${fullWidth}`] ??= nativeSelectVariants({ variant, fullWidth }));

/**
 * Gives a part its classes. Outside of a field they are the ones of the default look, so a part can stand
 * alone.
 */
const slotsOf = (context: NativeSelectContext): NativeSelectSlots =>
  slotsFor(context.variant, context.fullWidth);

/** One option as data, for `items` of the field. */
interface NativeSelectItem {
  /** Which choice this option is: the value of the field once it is chosen, also what the form sends. */
  value: string;
  /** The words of the option in the list. The browser takes plain text only. */
  label: string;
  /** This option cannot be chosen, the others still can. */
  isDisabled?: boolean;
}

/** Props of the whole field: what can be chosen, what is chosen, and what happens on a change. */
interface NativeSelectRootProps extends Omit<TextFieldPrimitiveProps, "children">, NativeSelectVariants {
  /**
   * `Label`, `NativeSelect.Trigger`, `Description` and `FieldError`, or a function that gets the state of the
   * field and returns them.
   */
  children?: Content | ((values: TextFieldRenderProps) => Content);
  /** The words over the field. Only without `children`. */
  label?: Content;
  /** A line of help under the field. Only without `children`. */
  description?: Content;
  /** What a person reads under the field while it is invalid. Only without `children`. */
  errorMessage?: FieldErrorRootProps["children"];
  /**
   * The options as data. They come and go with the data, told apart by `value`. Ignored when there are
   * `children`.
   */
  items?: readonly NativeSelectItem[];
}

/** The props that the parts inside need to know. */
const CONTEXT_PROPS = ["variant", "fullWidth"] as const;

/** The whole field. It keeps what is chosen, and connects the words, the help and the error with the list. */
const NativeSelectRoot = (props: NativeSelectRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "items",
    "label",
    "variant",
    "fullWidth",
  ]);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("NativeSelect", local, ["label", "description", "errorMessage", "items"]);
  const contextValue: NativeSelectContext = hasLiveProp(local, CONTEXT_PROPS)
    ? {
        inNativeSelect: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
      }
    : { inNativeSelect: true, variant: local.variant, fullWidth: local.fullWidth };
  /** The class of the field, ours and the app's together. */
  const classOf = (): string | ((values: TextFieldRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.variant, local.fullWidth).base());
  const cls = hasLiveProp(local, ["class", ...CONTEXT_PROPS])
    ? (values: TextFieldRenderProps) => renderClass(classOf(), values)
    : classOf();
  // Without it the browser would draw an empty field where the server had shown the first option. Read once.
  const defaultValue = untrack(() =>
    rest.defaultValue !== undefined || rest.value !== undefined || local.children !== undefined
      ? rest.defaultValue
      : local.items?.find((item) => !item.isDisabled)?.value,
  );

  return (
    <TextFieldPrimitive
      data-slot="native-select"
      {...(rest as TextFieldPrimitiveProps)}
      defaultValue={defaultValue}
      class={cls as never}
    >
      {(values: TextFieldRenderProps) => (
        <Provider token={NativeSelectContext} value={contextValue}>
          {local.children === undefined ? (
            <>
              {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
              <NativeSelectTrigger>
                <For each={() => local.items ?? []} by={(item: NativeSelectItem) => item.value}>
                  {(item: () => NativeSelectItem) => (
                    <NativeSelectOption value={item().value} disabled={item().isDisabled}>
                      {item().label}
                    </NativeSelectOption>
                  )}
                </For>
              </NativeSelectTrigger>
              {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
              {local.errorMessage !== undefined && <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>}
            </>
          ) : (
            renderChildren(local.children, values)
          )}
        </Provider>
      )}
    </TextFieldPrimitive>
  );
};

/** Props of the list itself, and of the box that holds it with its arrow. */
interface NativeSelectTriggerProps extends Omit<NativeSelectPrimitiveProps, "children"> {
  /** The options: `NativeSelect.Option`, in groups with `NativeSelect.OptGroup`. */
  children?: Content;
  /**
   * Added to our classes of the box around list and arrow, and wins over them. `class` goes to the `select`.
   */
  wrapperClass?: string;
  /**
   * An arrow of yours beside the list: a `select` can hold nothing but options. `null` leaves it out.
   * @default `<NativeSelect.Indicator />`
   */
  indicator?: Content | null;
}

/** The `select` of the browser, drawn as one of our fields, with the arrow over its end. */
const NativeSelectTrigger = (props: NativeSelectTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "wrapperClass", "indicator"]);
  const context = useContext(NativeSelectContext);
  /** The class of the `select`, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context).select());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_PROPS)
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();
  const indicator = local.indicator === undefined ? <NativeSelectIndicator /> : local.indicator;

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context).trigger, local.wrapperClass)}
      data-slot="native-select-trigger"
    >
      <NativeSelectPrimitive data-slot="native-select-select" {...(rest as object)} class={cls as never}>
        {local.children}
      </NativeSelectPrimitive>
      {indicator}
    </dom.div>
  );
};

/** Props of our own for the arrow at the end of the field. */
interface NativeSelectIndicatorProps {
  /**
   * An icon of yours in place of the arrow.
   * @default an arrow that folds up while the list is open, in browsers that tell it
   */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the arrow, together with everything a `span` takes. */
type NativeSelectIndicatorSpanProps = NativeSelectIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof NativeSelectIndicatorProps>;

/** The arrow at the end of the field. A press on it goes to the list under it. */
const NativeSelectIndicator = (props: NativeSelectIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(NativeSelectContext);
  const cls = composeSlotClassName(slotsOf(context).indicator, local.class);
  if (local.children)
    return (
      <dom.span aria-hidden="true" {...(rest as {})} class={cls} data-slot="native-select-indicator">
        {local.children}
      </dom.span>
    );
  // Two bars of `morph-icon.css`: no icon to load and no code.
  return (
    <dom.span
      aria-hidden="true"
      class={[cls, "morph-chevron"].join(" ").trim()}
      data-slot="native-select-default-indicator"
      {...(rest as {})}
    />
  );
};

/** Props of one option, the same as of an `option` of the browser. */
type NativeSelectOptionProps = OptionPrimitiveProps;

/** One option of the list. The browser draws it, with plain text only. */
const NativeSelectOption = (props: NativeSelectOptionProps): JSX.Element => {
  const context = useContext(NativeSelectContext);
  const { class: className, ...rest } = props;
  return (
    <OptionPrimitive
      data-slot="native-select-option"
      {...rest}
      class={composeSlotClassName(slotsOf(context).option, className)}
    />
  );
};

/** Props of a group of options, the same as of an `optgroup` of the browser. */
type NativeSelectOptGroupProps = OptGroupPrimitiveProps;

/** Options that belong together, under a heading from `label`. */
const NativeSelectOptGroup = (props: NativeSelectOptGroupProps): JSX.Element => {
  const context = useContext(NativeSelectContext);
  const { class: className, ...rest } = props;
  return (
    <OptGroupPrimitive
      data-slot="native-select-optgroup"
      {...rest}
      class={composeSlotClassName(slotsOf(context).optGroup, className)}
    />
  );
};

export {
  NativeSelectRoot,
  NativeSelectTrigger,
  NativeSelectIndicator,
  NativeSelectOption,
  NativeSelectOptGroup,
  NativeSelectContext,
};
export type {
  NativeSelectItem,
  NativeSelectRootProps,
  NativeSelectTriggerProps,
  NativeSelectIndicatorProps,
  NativeSelectIndicatorSpanProps,
  NativeSelectOptionProps,
  NativeSelectOptGroupProps,
  TextFieldRenderProps as NativeSelectRenderProps,
};
