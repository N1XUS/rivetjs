// Ported from HeroUI v3.2.6 packages/react/src/components/radio-group/radio-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { RadioGroup as RadioGroupPrimitive } from "@rivetjs/cdk/radio-group";
import type {
  RadioGroupPartsProps as RadioGroupPrimitiveProps,
  RadioGroupRenderProps,
} from "@rivetjs/cdk/radio-group";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { RadioGroupVariants } from "../../../styles/src/components/radio-group/index.ts";
import { radioGroupVariants } from "../../../styles/src/components/radio-group/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { LabelRoot } from "../label/label.tsx";
import { RadioRoot } from "../radio/radio.tsx";
import { radioMotion } from "./radio-motion.ts";
import { DEV } from "#dev";

/** One radio as data, for `items` of the group. */
interface RadioGroupItem {
  /** Which choice this radio is: the value of the group once it is chosen, also what the form sends. */
  value: string;
  /** The words beside the circle. */
  label: Content;
  /** A line of help under the words. */
  description?: Content;
  /** This radio cannot be chosen, the others still can. */
  isDisabled?: boolean;
}

/** Props of the whole group: what can be chosen, what is chosen, and what happens on a change. */
interface RadioGroupRootProps extends RadioGroupPrimitiveProps, RadioGroupVariants {
  /** The words over the group. Only without `children`. */
  label?: Content;
  /** A line of help under the words of the group. Only without `children`. */
  description?: Content;
  /** What a person reads under the radios while the group is invalid. Only without `children`. */
  errorMessage?: FieldErrorRootProps["children"];
  /**
   * The radios as data. They come and go with the data, told apart by `value`. Ignored when there are
   * `children`.
   */
  items?: readonly RadioGroupItem[];
}

/** The whole group. One radio is chosen at a time, and the arrow keys move the choice. */
const RadioGroupRoot = (props: RadioGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "items",
    "label",
    "onChange",
    "ref",
    "variant",
  ]);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("RadioGroup", local, ["label", "description", "errorMessage", "items"]);
  /** The class of the group, ours and the app's together. */
  const classOf = (): string | ((values: RadioGroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, radioGroupVariants({ variant: local.variant }));
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: RadioGroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  const shorthand = local.children === undefined;
  const motion = radioMotion(local);
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      {...(rest as Omit<RadioGroupPrimitiveProps, "children" | "class">)}
      class={cls as never}
      ref={motion.ref as never}
      onChange={motion.onChange}
    >
      {shorthand ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          <For each={() => local.items ?? []} by={(item: RadioGroupItem) => item.value}>
            {(item: () => RadioGroupItem) => (
              <RadioRoot
                value={item().value}
                isDisabled={item().isDisabled}
                label={item().label}
                description={item().description}
              />
            )}
          </For>
          {local.errorMessage !== undefined && <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>}
        </>
      ) : (
        (local.children as Content)
      )}
    </RadioGroupPrimitive>
  );
};

export { RadioGroupRoot };
export type { RadioGroupItem, RadioGroupRootProps };
