// Ported from HeroUI v3.2.6 packages/react/src/components/description/description.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Text } from "@rivetjs/cdk/text";
import type { TextProps } from "@rivetjs/cdk/text";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { DescriptionVariants } from "../../../styles/src/components/description/index.ts";
import { descriptionVariants } from "../../../styles/src/components/description/index.ts";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";
import { slotProbing } from "@rivetjs/cdk/slot-probe";

/** Props of the line of help, those of a cdk `Text`. */
interface DescriptionRootProps extends TextProps, DescriptionVariants {}

/** A line of help under a field. Inside of a field, screen readers read it together with the input. */
const DescriptionRoot = (props: DescriptionRootProps): JSX.Element => {
  // The cdk Text answers for the field: it notes that there is a line of help and draws nothing.
  if (slotProbing) return Text({ slot: props.slot ?? "description", id: props.id }) as JSX.Element;
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The class of the help, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) => descriptionVariants({ class: local.class });
  const cls = hasLiveProp(local, ["class"]) ? (values: unknown) => renderClass(classOf(), values) : classOf();

  return (
    <Text class={cls as string} data-slot="description" slot="description" {...rest}>
      {local.children}
    </Text>
  );
};

export { DescriptionRoot };

export type { DescriptionRootProps };
