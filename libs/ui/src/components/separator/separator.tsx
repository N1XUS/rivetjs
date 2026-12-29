// Ported from HeroUI v3.2.6 packages/react/src/components/separator/separator.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { slottedContext } from "@rivetjs/cdk/slots";
import { Separator as SeparatorPrimitive, SeparatorContext } from "@rivetjs/cdk/separator";
import type { SeparatorProps as SeparatorPrimitiveProps } from "@rivetjs/cdk/separator";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SeparatorVariants } from "../../../styles/src/components/separator/index.ts";
import { separatorVariants } from "../../../styles/src/components/separator/index.ts";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

/** Props of the line between two things. */
interface SeparatorRootProps extends Omit<SeparatorPrimitiveProps, "orientation">, SeparatorVariants {
  /** A short text in the middle of the line, such as "or". The line is then always horizontal. Read once. */
  children?: Content;
}

/** A thin line between two things, lying or standing. With children it has a text in its middle. */
const SeparatorRoot = (props: SeparatorRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "orientation", "variant"]);
  if (local.children !== undefined) {
    const line = separatorVariants({
      orientation: "horizontal",
      variant: local.variant,
      class: "separator-label__line",
    });
    return (
      <div
        class={local.class ? `separator-label ${local.class}` : "separator-label"}
        data-slot="separator-label"
        {...(rest as JSX.IntrinsicElements["div"])}
      >
        <span aria-hidden="true" class={line} />
        <span class="separator-label__content">{local.children}</span>
        <span aria-hidden="true" class={line} />
      </div>
    );
  }
  const context = slottedContext(SeparatorContext);
  const resolvedOrientation = local.orientation ?? context?.orientation ?? "horizontal";
  /** Our class and the one of the app, which may depend on the state of the line. */
  const classOf = (): string | ((values: never) => string) =>
    separatorVariants({ orientation: resolvedOrientation, variant: local.variant, class: local.class });
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: unknown) => renderClass(classOf(), values)
    : classOf();

  return (
    <SeparatorPrimitive
      data-orientation={resolvedOrientation}
      data-slot="separator"
      orientation={resolvedOrientation}
      class={cls as string}
      {...rest}
    />
  );
};

export { SeparatorRoot };

export type { SeparatorRootProps };
