// Ported from HeroUI v3.2.6 packages/react/src/components/input-group/input-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { TextArea as TextAreaPrimitive } from "@rivetjs/cdk/text-area";
import type { TextAreaProps as TextAreaPrimitiveProps } from "@rivetjs/cdk/text-area";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { InputGroupVariants } from "../../../styles/src/components/input-group/index.ts";
import { inputGroupVariants } from "../../../styles/src/components/input-group/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { TextFieldContext } from "../textfield/textfield-context.ts";
import { slotProbing } from "@rivetjs/cdk/slot-probe";

/** What the root shares with the parts inside. Empty for parts that stand outside of an `InputGroup`. */
type InputGroupContext = {
  /** Set inside of an `InputGroup`: parts outside of one take only the classes of the app. */
  inGroup?: true;
  /** The field takes the whole width of its parent. */
  fullWidth?: boolean;
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: InputGroupVariants["variant"];
};

/** Connects the root with the input and what stands around it. */
const InputGroupContext = createContext<InputGroupContext>({});

/** The functions that give the class of each part. */
type InputGroupSlots = ReturnType<typeof inputGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, InputGroupSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (fullWidth: boolean | undefined, variant: InputGroupVariants["variant"]): InputGroupSlots =>
  (SLOTS[`${!!fullWidth}|${variant}`] ??= inputGroupVariants({ fullWidth, variant }));

/** Gives a part its classes, or `undefined` when it stands outside of an `InputGroup`. */
const slotsOf = (context: InputGroupContext): InputGroupSlots | undefined =>
  context.inGroup ? slotsFor(context.fullWidth, context.variant) : undefined;

/** Props of the whole field, the box around the input and what stands beside it. */
interface InputGroupRootProps extends GroupPrimitiveProps, InputGroupVariants {
  /** Called on a click anywhere in the field, after the input got the focus. */
  onClick?: (event: MouseEvent) => void;
}

/** The box that looks like one field. A click beside the text puts the focus into the input. */
const InputGroupRoot = (props: InputGroupRootProps): JSX.Element => {
  // The server asks the enclosing field which parts it has: only the children answer.
  if (slotProbing) return props.children as JSX.Element;
  const [local, rest] = splitLive(props, ["children", "class", "fullWidth", "onClick", "variant"]);
  const textFieldContext = useContext(TextFieldContext);
  /** The colour of the field: its own `variant`, else the one of the `TextField` around it. */
  const resolvedVariant = () => local.variant ?? textFieldContext.variant;

  const isLive = hasLiveProp(local, ["fullWidth", "variant"]) || hasLiveProp(textFieldContext, ["variant"]);
  // Getters only when a field is live, so parts of a plain group keep their class as a plain text.
  const contextValue: InputGroupContext = isLive
    ? {
        inGroup: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return resolvedVariant();
        },
      }
    : { inGroup: true, fullWidth: local.fullWidth, variant: resolvedVariant() };

  /** The class of the field, ours and the app's together. */
  const classOf = (): string | ((values: GroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.fullWidth, resolvedVariant()).base());
  const cls =
    isLive || hasLiveProp(local, ["class"])
      ? (values: GroupRenderProps) => renderClass(classOf(), values)
      : classOf();

  /** Puts the focus into the field when the click was beside it, then calls `onClick` of the app. */
  const handleClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const field = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("input, textarea");
    // Enter or Space on a button in the group is a click too: the focus stays on that button.
    const isKeyPress = e.detail === 0 && !!target.closest("button, a");

    if (field && target !== field && !isKeyPress) field.focus();

    local.onClick?.(e);
  };

  // A function: JSX makes its elements at once, and the parts need the provider around them.
  /** The box with its parts, made inside the provider. */
  const content = () => (
    <GroupPrimitive {...(rest as object)} class={cls as never} data-slot="input-group" onClick={handleClick}>
      {local.children as Content}
    </GroupPrimitive>
  );

  return (
    <Provider token={InputGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the line a person types into, the same as of an `Input`. */
interface InputGroupInputProps extends InputPrimitiveProps {}

/** The line a person types into. The box around it draws the field, the input itself has no frame. */
const InputGroupInput = (props: InputGroupInputProps): JSX.Element => {
  // The cdk Input answers for the field: it takes an `id` of its own for the Label and draws nothing.
  if (slotProbing) return InputPrimitive({ id: props.id, slot: props.slot } as InputPrimitiveProps) as never;
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(InputGroupContext);
  /** The class of the input, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.input());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["fullWidth", "variant"])
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();

  return <InputPrimitive class={cls as never} data-slot="input-group-input" {...(rest as object)} />;
};

/** Props of what stands before the text. */
interface InputGroupPrefixProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** What stands before the text, such as an icon, a currency or `https://`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The place before the text, for an icon, a currency or the start of an address. */
const InputGroupPrefix = (props: InputGroupPrefixProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(InputGroupContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.prefix, local.class)}
      data-slot="input-group-prefix"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** Props of the text of several lines, the same as of a `TextArea`. */
interface InputGroupTextAreaProps extends TextAreaPrimitiveProps {}

/** A text of several lines in place of `InputGroup.Input`, for example a message with buttons beside it. */
const InputGroupTextArea = (props: InputGroupTextAreaProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(InputGroupContext);
  /** The class of the text area, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.input());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["fullWidth", "variant"])
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();

  return <TextAreaPrimitive class={cls as never} data-slot="input-group-textarea" {...(rest as object)} />;
};

/** Props of what stands after the text. */
interface InputGroupSuffixProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** What stands after the text, such as a unit, a spinner or a button. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The place after the text, for a unit, a spinner or a button such as copy or show password. */
const InputGroupSuffix = (props: InputGroupSuffixProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(InputGroupContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.suffix, local.class)}
      data-slot="input-group-suffix"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

export {
  InputGroupRoot,
  InputGroupInput,
  InputGroupTextArea,
  InputGroupPrefix,
  InputGroupSuffix,
  InputGroupContext,
};

export type {
  InputGroupRootProps,
  InputGroupInputProps,
  InputGroupTextAreaProps,
  InputGroupPrefixProps,
  InputGroupSuffixProps,
};
