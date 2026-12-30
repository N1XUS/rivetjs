// Ported from HeroUI v3.2.6 packages/react/src/components/input-group/input-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { TextArea as TextAreaPrimitive } from "@rivetjs/cdk/text-area";
import type { TextAreaProps as TextAreaPrimitiveProps } from "@rivetjs/cdk/text-area";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { InputGroupVariants } from "../../../styles/src/components/input-group/index.ts";
import { inputGroupVariants } from "../../../styles/src/components/input-group/index.ts";
import type { InputFrame } from "../../utils/input-frame.tsx";
import { frameClass, framePart, InputFrameContext } from "../../utils/input-frame.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { TextFieldContext } from "../textfield/textfield-context.ts";
import { slotProbing } from "@rivetjs/cdk/slot-probe";

/** The functions that give the class of each part. */
type InputGroupSlots = ReturnType<typeof inputGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, InputGroupSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (fullWidth: boolean | undefined, variant: InputGroupVariants["variant"]): InputGroupSlots =>
  (SLOTS[`${!!fullWidth}|${variant}`] ??= inputGroupVariants({ fullWidth, variant }));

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

  const frame: InputFrame = {
    isLive: hasLiveProp(local, ["fullWidth", "variant"]) || hasLiveProp(textFieldContext, ["variant"]),
    slots: () => slotsFor(local.fullWidth, resolvedVariant()),
  };
  const cls = frameClass<GroupRenderProps>(local, frame, "base");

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
    <Provider token={InputFrameContext} value={frame}>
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
  const cls = frameClass<InputRenderProps>(local, useContext(InputFrameContext), "input");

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
const InputGroupPrefix: (props: InputGroupPrefixProps) => JSX.Element = framePart(
  "prefix",
  "input-group-prefix",
);

/** Props of the text of several lines, the same as of a `TextArea`. */
interface InputGroupTextAreaProps extends TextAreaPrimitiveProps {}

/** A text of several lines in place of `InputGroup.Input`, for example a message with buttons beside it. */
const InputGroupTextArea = (props: InputGroupTextAreaProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const cls = frameClass<InputRenderProps>(local, useContext(InputFrameContext), "input");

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
const InputGroupSuffix: (props: InputGroupSuffixProps) => JSX.Element = framePart(
  "suffix",
  "input-group-suffix",
);

export { InputGroupRoot, InputGroupInput, InputGroupTextArea, InputGroupPrefix, InputGroupSuffix };

export type {
  InputGroupRootProps,
  InputGroupInputProps,
  InputGroupTextAreaProps,
  InputGroupPrefixProps,
  InputGroupSuffixProps,
};
