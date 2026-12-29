// Ported from HeroUI v3.2.6 packages/react/src/components/field-error/field-error.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { moveFieldMessage } from "../../utils/field-message.ts";
import { FieldError as FieldErrorPrimitive } from "@rivetjs/cdk/form";
import type { FieldErrorProps as FieldErrorPrimitiveProps } from "@rivetjs/cdk/form";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { FieldErrorVariants } from "../../../styles/src/components/field-error/index.ts";
import { fieldErrorVariants } from "../../../styles/src/components/field-error/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";
import { slotProbing } from "@rivetjs/cdk/slot-probe";

/** Props of the message under a field: its words, or a function that gets what the check found. */
interface FieldErrorRootProps extends Omit<FieldErrorPrimitiveProps, "motion">, FieldErrorVariants {
  /**
   * The message comes, changes and goes with motion, and a field that is sent wrong nudges once.
   * @default true
   */
  isAnimated?: boolean;
}

/**
 * What is wrong with a field, under it, for as long as it is wrong. Without `children` it says what the check
 * of the field found.
 */
const FieldErrorRoot = (props: FieldErrorRootProps): JSX.Element => {
  // The server only asks which parts the field has, and this one has nothing to answer.
  if (slotProbing) return null as never;
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated"]);
  /** The class of the message, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class, fieldErrorVariants());
  const cls = hasLiveProp(local, ["class"]) ? (values: unknown) => renderClass(classOf(), values) : classOf();

  return (
    <FieldErrorPrimitive
      data-visible
      class={cls as never}
      data-slot="field-error"
      motion={local.isAnimated === false ? undefined : moveFieldMessage}
      {...rest}
    >
      {local.children}
    </FieldErrorPrimitive>
  );
};

export { FieldErrorRoot };

export type { FieldErrorRootProps };
