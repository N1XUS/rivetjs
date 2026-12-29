// Ported from HeroUI v3.2.6 packages/react/src/components/color-field/color-field.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Color } from "@rivetjs/cdk/color";
import { ColorField as ColorFieldPrimitive } from "@rivetjs/cdk/color-field";
import type {
  ColorFieldProps as ColorFieldPrimitiveProps,
  ColorFieldRenderProps,
} from "@rivetjs/cdk/color-field";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ColorFieldVariants } from "../../../styles/src/components/color-field/index.ts";
import { colorFieldVariants } from "../../../styles/src/components/color-field/index.ts";
import { colorProps } from "../../utils/color-value.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** Props of the field in which a color is typed. */
interface ColorFieldRootProps extends ColorFieldPrimitiveProps, ColorFieldVariants {}

/**
 * The field in which a color is typed, as a hex value or as the number of one `channel`. It holds label,
 * input and texts.
 */
function ColorFieldRoot(props: ColorFieldRootProps): JSX.Element {
  const [local, rest] = splitLive(props, ["children", "class", "fullWidth", "value", "defaultValue"]);
  /** The class of the field, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, colorFieldVariants({ fullWidth: local.fullWidth }));
  const cls = hasLiveProp(local, ["class", "fullWidth"])
    ? (values: ColorFieldRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <ColorFieldPrimitive
      data-slot="color-field"
      {...(rest as object)}
      {...colorProps(local, ["value", "defaultValue"])}
      class={cls as never}
    >
      {local.children as Content}
    </ColorFieldPrimitive>
  );
}

export { ColorFieldRoot };

export type { ColorFieldRootProps, Color as ColorValue };
