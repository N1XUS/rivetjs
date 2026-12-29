// Ported from HeroUI v3.2.6 packages/react/src/components/color-input-group/color-input-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ColorInputGroupVariants } from "../../../styles/src/components/color-input-group/index.ts";
import { colorInputGroupVariants } from "../../../styles/src/components/color-input-group/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** What the frame shares with the parts inside. */
type ColorInputGroupContext = {
  /** Set inside of a `ColorInputGroup`: parts outside of one take only the classes of the app. */
  inGroup?: true;
  /** Lets the frame take the whole width it stands in. @default false */
  fullWidth?: boolean;
  /** White with a shadow, or grey without one. Without it the look follows the ground. */
  variant?: ColorInputGroupVariants["variant"];
};

/** Connects the frame with the parts inside. */
const ColorInputGroupContext = createContext<ColorInputGroupContext>({});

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

/** The classes for a part, `undefined` outside of a `ColorInputGroup`. */
const slotsOf = (context: ColorInputGroupContext): ColorInputGroupSlots | undefined =>
  context.inGroup ? slotsFor(context.fullWidth, context.variant) : undefined;

/** Props of the frame around the input, which looks like one field. */
interface ColorInputGroupRootProps extends GroupPrimitiveProps, ColorInputGroupVariants {}

/** The frame that makes input, prefix and suffix look like one field. Put it into a `ColorField`. */
const ColorInputGroupRoot = (props: ColorInputGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fullWidth", "variant"]);
  const isLive = hasLiveProp(local, ["fullWidth", "variant"]);
  const contextValue: ColorInputGroupContext = isLive
    ? {
        inGroup: true,
        /** Read again on every use, as the prop is live. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read again on every use, as the prop is live. */
        get variant() {
          return local.variant;
        },
      }
    : { inGroup: true, fullWidth: local.fullWidth, variant: local.variant };
  /** The class of the frame, ours and the app's together. */
  const classOf = (): string | ((values: GroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.fullWidth, local.variant).base());
  const cls =
    isLive || hasLiveProp(local, ["class"])
      ? (values: GroupRenderProps) => renderClass(classOf(), values)
      : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <GroupPrimitive class={cls as never} data-slot="color-input-group" {...(rest as object)}>
      {local.children as Content}
    </GroupPrimitive>
  );

  return (
    <Provider token={ColorInputGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the place before the input. */
interface ColorInputGroupPrefixProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands before the typed color, mostly a `ColorSwatch`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a part that is drawn as a `div`, the default. */
type DivPartProps = ColorInputGroupPrefixProps & Omit<JSX.IntrinsicElements["div"], "children" | "class">;

/** The place before the input, for a swatch of the typed color or an icon. */
const ColorInputGroupPrefix = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ColorInputGroupPrefixProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DivPartProps, ["children", "class"]);
  const context = useContext(ColorInputGroupContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.prefix, local.class)}
      data-slot="color-input-group-prefix"
      {...(rest as object)}
    >
      {local.children}
    </dom.div>
  );
};

/** Props of the input in which the color is typed. */
interface ColorInputGroupInputProps extends InputPrimitiveProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The input in which the color is typed. It gets its value from the `ColorField` around it. */
const ColorInputGroupInput = (props: ColorInputGroupInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(ColorInputGroupContext);
  /** The class of the input, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.input());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["fullWidth", "variant"])
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();

  return <InputPrimitive class={cls as never} data-slot="color-input-group-input" {...(rest as object)} />;
};

/** Props of the place after the input. */
interface ColorInputGroupSuffixProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands after the typed color, such as a button that copies it. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The place after the input, for an icon or a small button. */
const ColorInputGroupSuffix = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ColorInputGroupSuffixProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DivPartProps, ["children", "class"]);
  const context = useContext(ColorInputGroupContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.suffix, local.class)}
      data-slot="color-input-group-suffix"
      {...(rest as object)}
    >
      {local.children}
    </dom.div>
  );
};

export {
  ColorInputGroupContext,
  ColorInputGroupRoot,
  ColorInputGroupInput,
  ColorInputGroupPrefix,
  ColorInputGroupSuffix,
};

export type {
  ColorInputGroupRootProps,
  ColorInputGroupInputProps,
  ColorInputGroupPrefixProps,
  ColorInputGroupSuffixProps,
};
