// Ported from HeroUI v3.2.6 packages/react/src/components/textfield/textfield.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TextField as TextFieldPrimitive } from "@rivetjs/cdk/text-field";
import type {
  TextFieldProps as TextFieldPrimitiveProps,
  TextFieldRenderProps,
} from "@rivetjs/cdk/text-field";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { TextFieldVariants } from "../../../styles/src/components/textfield/index.ts";
import { textFieldVariants } from "../../../styles/src/components/textfield/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { InputRoot } from "../input/input.tsx";
import { LabelRoot } from "../label/label.tsx";
import { FormFieldsContext } from "../../utils/form-fields.ts";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";
import { DEV } from "#dev";
import { TextFieldContext, type TextFieldContextValue } from "./textfield-context.ts";

/** Props of the whole field: what is typed, what is allowed, and what happens on a change. */
interface TextFieldRootProps extends TextFieldPrimitiveProps, TextFieldVariants {
  /**
   * The colour of the field: `primary` is white with a shadow, `secondary` grey without one.
   * @default by ground: grey on a white surface, white elsewhere
   */
  variant?: "primary" | "secondary";
  /** The words over the field. Only without `children`. */
  label?: Content;
  /** A line of help under the field. Only without `children`. */
  description?: Content;
  /**
   * What a person reads under the field while it is invalid, or a function of what the check found. Only
   * without `children`.
   */
  errorMessage?: FieldErrorRootProps["children"];
  /** Stands in the empty field, as an example of what to type. Only without `children`. */
  placeholder?: string;
}

/** The props that change the class of the field. */
const STYLE_PROPS = ["class", "fullWidth"] as const;

/**
 * The whole field. It connects label, help and message with the input, and checks what was typed. In a `Form`
 * with a store a field with a `name` starts with the value of the store.
 */
const TextFieldRoot = (props: TextFieldRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "fullWidth",
    "label",
    "placeholder",
    "variant",
  ]);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("TextField", local, ["label", "description", "errorMessage", "placeholder"]);
  // A constant of the body, not inline: the build can send only such a function with a page from the server.
  /** The class of the field, ours and the app's together. */
  const classOf = (): string | ((values: TextFieldRenderProps) => string) =>
    composeTwRenderProps(local.class as never, textFieldVariants({ fullWidth: local.fullWidth }));
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: TextFieldRenderProps) => renderClass(classOf(), values)
    : classOf();
  const fields = useContext(FormFieldsContext);
  const name = fields && rest.value === undefined && rest.defaultValue === undefined ? rest.name : undefined;
  const echo = name !== undefined ? { defaultValue: fields!.defaultValue(name) } : undefined;

  return (
    <TextFieldPrimitive data-slot="textfield" {...rest} {...echo} class={cls as never}>
      {(values: TextFieldRenderProps) => {
        // A getter only when `variant` is live, so the input of a plain field keeps its class as plain text.
        const contextValue: TextFieldContextValue = hasLiveProp(local, ["variant"])
          ? {
              /** Read by the input when asked, so a live prop changes it in place. */
              get variant() {
                return local.variant;
              },
            }
          : { variant: local.variant };
        return (
          <Provider token={TextFieldContext} value={contextValue}>
            {local.children === undefined ? (
              <>
                {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
                <InputRoot placeholder={local.placeholder} />
                {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
                {(local.errorMessage !== undefined || fields !== undefined) && (
                  <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>
                )}
              </>
            ) : (
              renderChildren(local.children, values)
            )}
          </Provider>
        );
      }}
    </TextFieldPrimitive>
  );
};

export { TextFieldRoot, TextFieldContext };

export type { TextFieldRootProps };
