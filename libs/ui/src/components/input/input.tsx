// Ported from HeroUI v3.2.6 packages/react/src/components/input/input.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { InputVariants } from "../../../styles/src/components/input/index.ts";
import { inputVariants } from "../../../styles/src/components/input/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ComboBoxContext } from "../combo-box/combo-box-context.ts";
import { TextFieldContext } from "../textfield/textfield-context.ts";
import { slotProbing } from "@rivetjs/cdk/slot-probe";

/** Props of the input: everything an `input` of the browser takes, and its look. */
interface InputRootProps extends InputPrimitiveProps, InputVariants {}

/** The props that change the class of the input. */
const STYLE_PROPS = ["class", "fullWidth", "variant"] as const;

/** A field for one line of text. Inside of a `TextField` it takes label, help and check from there. */
const InputRoot = (props: InputRootProps): JSX.Element => {
  // The cdk Input answers for the field: it takes an `id` of its own for the Label and draws nothing.
  if (slotProbing) return InputPrimitive({ id: props.id, slot: props.slot } as InputPrimitiveProps) as never;
  const [local, rest] = splitLive(props, STYLE_PROPS);
  const textFieldContext = useContext(TextFieldContext);
  const comboBoxContext = useContext(ComboBoxContext);

  /** The colour of the input: its own, else the one of the `TextField` or the `ComboBox` around it. */
  const variant = () => local.variant ?? textFieldContext.variant ?? comboBoxContext.variant;

  /** The class of the input, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(
      local.class as never,
      inputVariants({ fullWidth: local.fullWidth, variant: variant() }),
    );
  const cls =
    hasLiveProp(local, STYLE_PROPS) ||
    hasLiveProp(textFieldContext, ["variant"]) ||
    hasLiveProp(comboBoxContext, ["variant"])
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();

  // `object`: the cdk types refuse `r:slot`, an attribute that only the build writes.
  return <InputPrimitive class={cls as never} data-slot="input" {...(rest as object)} />;
};

export { InputRoot };

export type { InputRootProps };
