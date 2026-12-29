// Ported from HeroUI v3.2.6 packages/react/src/components/color-swatch/color-swatch.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColorSwatch as ColorSwatchPrimitive } from "@rivetjs/cdk/color-swatch";
import type {
  ColorSwatchProps as ColorSwatchPrimitiveProps,
  ColorSwatchRenderProps,
} from "@rivetjs/cdk/color-swatch";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ColorSwatchVariants } from "../../../styles/src/components/color-swatch/index.ts";
import { colorSwatchVariants } from "../../../styles/src/components/color-swatch/index.ts";
import { colorProps } from "../../utils/color-value.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** A style as an object, the way our parts write it. */
type StyleObject = Record<string, string | number | undefined>;

/** Props of the small sample that shows one color. */
interface ColorSwatchRootProps extends ColorSwatchPrimitiveProps, ColorSwatchVariants {}

/**
 * A small sample of one color. Inside of a `ColorPicker` it shows the picked color, without a `color` of its
 * own.
 */
const ColorSwatchRoot = (props: ColorSwatchRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "shape", "size", "style", "color"]);
  /** The class of the swatch, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, colorSwatchVariants({ shape: local.shape, size: local.size }));
  const cls = hasLiveProp(local, ["class", "shape", "size"])
    ? (values: ColorSwatchRenderProps) => renderClass(classOf(), values)
    : classOf();
  const style = local.style;

  return (
    <ColorSwatchPrimitive
      {...(rest as object)}
      {...colorProps(local, ["color"])}
      class={cls as never}
      data-slot="color-swatch"
      style={(
        renderProps: ColorSwatchRenderProps & {
          /** The style of the swatch with its color, before ours is added. */
          defaultStyle: StyleObject;
        },
      ) => {
        const userStyle =
          typeof style === "function" ? (style as (v: unknown) => StyleObject)(renderProps) : style;
        return {
          "--color-swatch-current": renderProps.color().toString("css"),
          ...(userStyle as StyleObject),
        };
      }}
    />
  );
};

export { ColorSwatchRoot };

export type { ColorSwatchRootProps };
