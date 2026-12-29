// Ported from HeroUI v3.2.6 packages/react/src/components/textarea/textarea.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TextArea as TextAreaPrimitive } from "@rivetjs/cdk/text-area";
import type { InputRenderProps, TextAreaProps as TextAreaPrimitiveProps } from "@rivetjs/cdk/text-area";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { TextAreaVariants } from "../../../styles/src/components/textarea/index.ts";
import { textAreaVariants } from "../../../styles/src/components/textarea/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { TextFieldContext } from "../textfield/textfield-context.ts";
import { slotProbing } from "@rivetjs/cdk/slot-probe";

/** Props of the text area: everything a `textarea` of the browser takes, and its look. */
interface TextAreaRootProps extends TextAreaPrimitiveProps, TextAreaVariants {}

/** The props that change the class of the text area. */
const STYLE_PROPS = ["class", "fullWidth", "variant"] as const;

/** A field for several lines of text. Inside of a `TextField` it takes label, help and check from there. */
const TextAreaRoot = (props: TextAreaRootProps): JSX.Element => {
  // The cdk TextArea answers for the field: it takes an `id` of its own for the Label and draws nothing.
  if (slotProbing)
    return TextAreaPrimitive({ id: props.id, slot: props.slot } as TextAreaPrimitiveProps) as never;
  const [local, rest] = splitLive(props, STYLE_PROPS);
  const textFieldContext = useContext(TextFieldContext);
  /** The colour of the text area: its own, else the one of the `TextField` around it. */
  const resolvedVariant = () => local.variant ?? textFieldContext?.variant;

  /** The class of the text area, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(
      local.class as never,
      textAreaVariants({ fullWidth: local.fullWidth, variant: resolvedVariant() }),
    );
  const cls =
    hasLiveProp(local, STYLE_PROPS) || hasLiveProp(textFieldContext, ["variant"])
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();

  // `object`: the cdk types refuse `r:slot`, an attribute that only the build writes.
  return <TextAreaPrimitive data-slot="textarea" class={cls as never} {...(rest as object)} />;
};

export { TextAreaRoot };

export type { TextAreaRootProps };
