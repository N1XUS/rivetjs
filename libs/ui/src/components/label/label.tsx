// Ported from HeroUI v3.2.6 packages/react/src/components/label/label.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Label as LabelPrimitive } from "@rivetjs/cdk/label";
import type { LabelProps as LabelPrimitiveProps } from "@rivetjs/cdk/label";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { LabelVariants } from "../../../styles/src/components/label/index.ts";
import { labelVariants } from "../../../styles/src/components/label/index.ts";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";
import { slotProbing } from "@rivetjs/cdk/slot-probe";

/**
 * Props of the words that name a field. `isRequired`, `isDisabled` and `isInvalid` only change how they look.
 */
interface LabelRootProps extends LabelPrimitiveProps, LabelVariants {}

/** The props that change the class of the label. */
const STYLE_PROPS = ["class", "isDisabled", "isInvalid", "isRequired"] as const;

/**
 * The words that name a field. Inside of a field they belong to its input by themselves, elsewhere give the
 * `id` of the input as `htmlFor`.
 */
const LabelRoot = (props: LabelRootProps): JSX.Element => {
  // The server only asks which parts the field has, and a label has nothing to answer.
  if (slotProbing) return null as never;
  const [local, rest] = splitLive(props, ["children", ...STYLE_PROPS]);
  /** The class of the label, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) =>
    labelVariants({
      isRequired: local.isRequired,
      isDisabled: local.isDisabled,
      isInvalid: local.isInvalid,
      class: local.class,
    });
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: unknown) => renderClass(classOf(), values)
    : classOf();

  return (
    <LabelPrimitive class={cls as string} data-slot="label" {...rest}>
      {local.children}
    </LabelPrimitive>
  );
};

export { LabelRoot };

export type { LabelRootProps };
