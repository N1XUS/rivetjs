// Ported from HeroUI v3.2.6 packages/react/src/components/combo-box/combo-box.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import {
  ComboBox as ComboBoxPrimitive,
  ComboBoxStateContext,
  ComboBoxValue as ComboBoxValuePrimitive,
} from "@rivetjs/cdk/combobox";
import type {
  ComboBoxProps as ComboBoxPrimitiveProps,
  ComboBoxRenderProps,
  ComboBoxState,
  ComboBoxValueProps as ComboBoxValuePrimitiveProps,
  ComboBoxValueRenderProps,
  SelectionMode,
} from "@rivetjs/cdk/combobox";
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { signal, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ComboBoxVariants } from "../../../styles/src/components/combo-box/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ListMotionContext, motionOf } from "../../utils/motion-context.ts";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { InputRoot } from "../input/input.tsx";
import { LabelRoot } from "../label/label.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import { ListBoxItemWithIndicator, type ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { createTagMarks, takesSeveral, pressTagKey } from "../../utils/selected-tags/keys.ts";
import type { ChosenOnly } from "../../utils/selected-tags/index.ts";
import { ComboBoxContext } from "./combo-box-context.ts";
import { ComboBoxPopover } from "./popover.tsx";
import type { ComboBoxPopoverProps } from "./popover.tsx";
import { slotsOf } from "./slots.ts";
import { ComboBoxTags } from "./tags.tsx";
import type { ComboBoxContextValue } from "./combo-box-context.ts";
import { isSlot } from "@rivetjs/runtime/slot";

/** Props of the whole field: what can be chosen, what is typed and chosen, and what happens on a change. */
type ComboBoxRootProps<T extends object = object, M extends SelectionMode = "single"> = Omit<
  ComboBoxPrimitiveProps<T, M>,
  "children"
> &
  ComboBoxVariants & {
    /**
     * The colour of the field: `primary` is white with a shadow, `secondary` grey without one.
     * @default by ground: grey on a white surface, white elsewhere
     */
    variant?: "primary" | "secondary";
    /**
     * The words over the field. With it (or another prop of the short form) the root makes input, panel and
     * list itself, and `children` are only the options.
     */
    label?: Content;
    /** Grey text in the empty input, which also asks for the short form. */
    placeholder?: string;
    /** A line of help under the field, which also asks for the short form. */
    description?: Content;
    /** What a person reads under the field while it is invalid. Also asks for the short form. */
    errorMessage?: FieldErrorRootProps["children"];
    /**
     * The panel comes out of the field, and the options move to their new places when they are filtered. The
     * panel reads it once.
     * @default true
     */
    isAnimated?: boolean;
  } & (
    | {
        /** Left out: the options stand in `children`. */
        items?: undefined;
        /** The parts of the field in your order, or in the short form only the options. */
        children?: ComboBoxPrimitiveProps<T, M>["children"];
      }
    | {
        /**
         * The options as data. Without parts as `children` the root makes input, panel and list itself, with
         * parts the `ListBox` in them shows these options.
         */
        items: Iterable<T>;
        /** The parts of the field, or a function that gives the `ComboBox.Item` for one entry of `items`. */
        children?: ComboBoxPrimitiveProps<T, M>["children"] | ((item: T) => Content);
      }
  );

/** The whole field. It keeps what is typed and chosen, narrows the list and knows whether it is open. */
function ComboBoxRoot<T extends object = object, M extends SelectionMode = "single">(
  props: ComboBoxRootProps<T, M>,
): JSX.Element {
  const [local, rest] = splitLive(props as ComboBoxRootProps, [
    "children",
    "class",
    "description",
    "errorMessage",
    "fullWidth",
    "isAnimated",
    "label",
    "menuTrigger",
    "placeholder",
    "variant",
  ]);
  const isMultiple = takesSeveral(rest);
  const marks = isMultiple ? createTagMarks() : undefined;
  const only = isMultiple ? signal<ChosenOnly | null>(null) : undefined;
  const contextValue: ComboBoxContextValue = hasLiveProp(local, ["fullWidth", "variant"])
    ? {
        inComboBox: true,
        marks,
        only,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
      }
    : { inComboBox: true, marks, only, fullWidth: local.fullWidth, variant: local.variant };
  /** The class of the field, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(contextValue)?.base()) as
      string | ((v: ComboBoxRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "fullWidth"])
    ? (values: ComboBoxRenderProps) => renderClass(classOf(), values)
    : classOf();
  // Parts as children win over the short form; the `ListBox` in them shows `items`. Decided once.
  const compound =
    (
      rest as {
        /** The options as data, still among the props that go on to the cdk. */
        items?: unknown;
      }
    ).items !== undefined && isSlot(local.children);
  const auto =
    !compound &&
    (local.label !== undefined ||
      local.placeholder !== undefined ||
      local.description !== undefined ||
      local.errorMessage !== undefined ||
      (
        rest as {
          /** The options as data, still among the props that go on to the cdk. */
          items?: unknown;
        }
      ).items !== undefined);
  /** The field with its parts, made inside the providers because JSX makes its elements at once. */
  const content = () => (
    <ComboBoxPrimitive
      data-slot="combo-box"
      menuTrigger={local.menuTrigger ?? "focus"}
      {...(rest as ComboBoxPrimitiveProps)}
      class={cls as never}
    >
      {auto ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          <ComboBoxInputGroup>
            {isMultiple && <ComboBoxTags />}
            <InputRoot placeholder={local.placeholder} />
            <ComboBoxTrigger />
          </ComboBoxInputGroup>
          <ComboBoxPopover>
            <ListBoxRoot>{local.children as never}</ListBoxRoot>
          </ComboBoxPopover>
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          {local.errorMessage !== undefined && <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>}
        </>
      ) : (
        local.children
      )}
    </ComboBoxPrimitive>
  );

  return (
    <Provider token={ComboBoxContext} value={contextValue}>
      <Provider token={ListMotionContext} value={motionOf(local)}>
        {content()}
      </Provider>
    </Provider>
  );
}

/** Props of the box around the input and its button. */
interface ComboBoxInputGroupProps extends GroupPrimitiveProps {
  /** An `Input` and then the `ComboBox.Trigger`. */
  children?: Content;
}

/** The box that looks like one field: the input and the button that opens the list. */
const ComboBoxInputGroup = (props: ComboBoxInputGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onKeyDown"]);
  const context = useContext(ComboBoxContext);
  /** The class of the box, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.inputGroup()) as
      string | ((v: GroupRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: GroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <GroupPrimitive
      {...(rest as GroupPrimitiveProps)}
      class={cls as never}
      data-slot="combo-box-input-group"
      onKeyDown={(event: KeyboardEvent) => {
        local.onKeyDown?.(event);
        pressTagKey(context.marks, event);
      }}
    >
      {local.children}
    </GroupPrimitive>
  );
};

/** Props of the text of what is chosen. `children` may be a function that draws it another way. */
interface ComboBoxValueProps<T extends object = object> extends ComboBoxValuePrimitiveProps<T> {}

/** What is chosen, as text outside of the input. Mostly for a choice of several options. */
const ComboBoxValue = <T extends object = object>(props: ComboBoxValueProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as unknown as ComboBoxValueProps, ["children", "class"]);
  const context = useContext(ComboBoxContext);
  /** The class of the value, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.value()) as
      string | ((v: ComboBoxValueRenderProps<T>) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ComboBoxValueRenderProps<T>) => renderClass(classOf(), values)
    : classOf();

  return (
    <ComboBoxValuePrimitive
      class={cls as never}
      data-slot="combo-box-value"
      {...(rest as ComboBoxValuePrimitiveProps)}
    >
      {local.children as never}
    </ComboBoxValuePrimitive>
  );
};

/** Props of the button in the field that opens the whole list. */
interface ComboBoxTriggerProps extends ButtonProps {
  /** Added to our classes, and wins over them. A function gets the state of the button. */
  class?: ButtonProps["class"];
  /** An icon of yours in place of the arrow. @default an arrow that folds up while the list is open */
  children?: Content;
}

/** The button at the end of the input that opens the list without typing. */
const ComboBoxTrigger = (props: ComboBoxTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ComboBoxContext);
  const state = useContext(ComboBoxStateContext) as ComboBoxState<any, SelectionMode> | null;
  /** The class of the button, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as
      string | ((v: ButtonRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <Button
      class={cls as never}
      data-open={(() => (state?.isOpen() ? "true" : undefined)) as never}
      data-slot="combo-box-trigger"
      {...(rest as ButtonProps)}
    >
      {local.children ?? (
        // Two bars of `morph-icon.css` that fold up on `data-open`: no icon to load and no code.
        <span
          aria-hidden="true"
          class="morph-chevron"
          data-open={state?.isOpen() ? "true" : undefined}
          data-slot="combo-box-trigger-default-icon"
        />
      )}
    </Button>
  );
};

/** Props of one option of the list. */
interface ComboBoxItemProps<T extends object = object> extends ListBoxItemRootProps<T> {}

/** One option with the mark of what is chosen. Its text for the search comes from plain text children. */
const ComboBoxItem = ListBoxItemWithIndicator as <T extends object = object>(
  props: ComboBoxItemProps<T>,
) => JSX.Element;

export {
  ComboBoxRoot,
  ComboBoxInputGroup,
  ComboBoxValue,
  ComboBoxTrigger,
  ComboBoxPopover,
  ComboBoxItem,
  ComboBoxContext,
};

export type {
  ComboBoxRootProps,
  ComboBoxInputGroupProps,
  ComboBoxValueProps,
  ComboBoxValueRenderProps,
  ComboBoxTriggerProps,
  ComboBoxPopoverProps,
  ComboBoxItemProps,
};
