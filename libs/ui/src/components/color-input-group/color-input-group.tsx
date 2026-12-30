// Ported from HeroUI v3.2.6 packages/react/src/components/color-input-group/color-input-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ColorInputGroupVariants } from "../../../styles/src/components/color-input-group/index.ts";
import { colorInputGroupVariants } from "../../../styles/src/components/color-input-group/index.ts";
import type { FramePartProps, InputFrame } from "../../utils/input-frame.tsx";
import { frameClass, framePart, InputFrameContext } from "../../utils/input-frame.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";

/** The functions that give the class of each part. */
type ColorInputGroupSlots = ReturnType<typeof colorInputGroupVariants>;

/** The classes that were already made, by width and variant. */
const SLOTS: Record<string, ColorInputGroupSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (
  fullWidth: boolean | undefined,
  variant: ColorInputGroupVariants["variant"],
): ColorInputGroupSlots =>
  (SLOTS[`${!!fullWidth}|${variant}`] ??= colorInputGroupVariants({ fullWidth, variant }));

/** Props of the frame around the input, which looks like one field. */
interface ColorInputGroupRootProps extends GroupPrimitiveProps, ColorInputGroupVariants {}

/** The frame that makes input, prefix and suffix look like one field. Put it into a `ColorField`. */
const ColorInputGroupRoot = (props: ColorInputGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fullWidth", "variant"]);
  const frame: InputFrame = {
    isLive: hasLiveProp(local, ["fullWidth", "variant"]),
    slots: () => slotsFor(local.fullWidth, local.variant),
  };
  const cls = frameClass<GroupRenderProps>(local, frame, "base");
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <GroupPrimitive class={cls as never} data-slot="color-input-group" {...(rest as object)}>
      {local.children as Content}
    </GroupPrimitive>
  );

  return (
    <Provider token={InputFrameContext} value={frame}>
      {content()}
    </Provider>
  );
};

/** Props of the place before the input. */
interface ColorInputGroupPrefixProps<
  E extends keyof JSX.IntrinsicElements = "div",
> extends FramePartProps<E> {
  /** What stands before the typed color, mostly a `ColorSwatch`. */
  children?: Content;
}

/** The place before the input, for a swatch of the typed color or an icon. */
const ColorInputGroupPrefix = framePart("prefix", "color-input-group-prefix");

/** Props of the input in which the color is typed. */
interface ColorInputGroupInputProps extends InputPrimitiveProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The input in which the color is typed. It gets its value from the `ColorField` around it. */
const ColorInputGroupInput = (props: ColorInputGroupInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const cls = frameClass<InputRenderProps>(local, useContext(InputFrameContext), "input");

  return <InputPrimitive class={cls as never} data-slot="color-input-group-input" {...(rest as object)} />;
};

/** Props of the place after the input. */
interface ColorInputGroupSuffixProps<
  E extends keyof JSX.IntrinsicElements = "div",
> extends FramePartProps<E> {
  /** What stands after the typed color, such as a button that copies it. */
  children?: Content;
}

/** The place after the input, for an icon or a small button. */
const ColorInputGroupSuffix = framePart("suffix", "color-input-group-suffix");

export { ColorInputGroupRoot, ColorInputGroupInput, ColorInputGroupPrefix, ColorInputGroupSuffix };

export type {
  ColorInputGroupRootProps,
  ColorInputGroupInputProps,
  ColorInputGroupPrefixProps,
  ColorInputGroupSuffixProps,
};
