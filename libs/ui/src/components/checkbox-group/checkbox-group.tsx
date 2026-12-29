// Ported from HeroUI v3.2.6 packages/react/src/components/checkbox-group/checkbox-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { CheckboxGroup as CheckboxGroupPrimitive } from "@rivetjs/cdk/checkbox";
import type {
  CheckboxGroupProps as CheckboxGroupPrimitiveProps,
  CheckboxGroupRenderProps,
} from "@rivetjs/cdk/checkbox";
import { bindRef, For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CheckboxGroupVariants } from "../../../styles/src/components/checkbox-group/index.ts";
import { checkboxGroupVariants } from "../../../styles/src/components/checkbox-group/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CheckboxRoot } from "../checkbox/checkbox.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { LabelRoot } from "../label/label.tsx";
import { markCascade } from "./cascade.ts";
import { CheckboxGroupContext, type CheckboxGroupContextValue } from "./context.ts";
import { DEV } from "#dev";

/** One checkbox as data, for `items` of the group. */
interface CheckboxGroupItem {
  /**
   * Which choice this checkbox is: stands in the value of the group while it is chosen, also what the form
   * sends.
   */
  value: string;
  /** The words beside the box. */
  label: Content;
  /** A line of help under the words. */
  description?: Content;
  /** This checkbox cannot be chosen, the others still can. */
  isDisabled?: boolean;
}

/** Props of the whole group: what can be chosen, what is chosen, and what happens on a change. */
interface CheckboxGroupProps extends CheckboxGroupPrimitiveProps, CheckboxGroupVariants {
  /** The words over the group. Only without `children`. */
  label?: Content;
  /** A line of help under the words of the group. Only without `children`. */
  description?: Content;
  /** What a person reads under the checkboxes while the group is invalid. Only without `children`. */
  errorMessage?: FieldErrorRootProps["children"];
  /**
   * The checkboxes as data. They come and go with the data, told apart by `value`. Ignored when there are
   * `children`.
   */
  items?: readonly CheckboxGroupItem[];
}

/** A choice of several, with all of them in sight. Any number can be chosen, each with Tab and Space. */
const CheckboxGroup = (props: CheckboxGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "items",
    "label",
    "ref",
    "variant",
  ]);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("CheckboxGroup", local, ["label", "description", "errorMessage", "items"]);
  const contextValue: CheckboxGroupContextValue = hasLiveProp(local, ["variant"])
    ? {
        /** Read by the checkboxes when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
      }
    : { variant: local.variant };
  /** The class of the group, ours and the app's together. */
  const classOf = (): string | ((values: CheckboxGroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, checkboxGroupVariants({ variant: local.variant }));
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: CheckboxGroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  const shorthand = local.children === undefined;
  let group: HTMLDivElement | null = null;
  // Only the app's own value can change several boxes at once.
  if (props.value !== undefined)
    markCascade(
      () => group,
      () => {
        const value = props.value!;
        return typeof value === "function" ? value() : value;
      },
    );
  /** Keeps the element of the group for the marks, and hands it to the `ref` of the app. */
  const root = (element: HTMLDivElement | null): void => {
    group = element;
    bindRef(element as never, local.ref as never);
  };
  /** The group with its checkboxes, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <CheckboxGroupPrimitive
      class={cls as never}
      data-slot="checkbox-group"
      {...(rest as object)}
      ref={root as never}
    >
      {shorthand ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          <For each={() => local.items ?? []} by={(item: CheckboxGroupItem) => item.value}>
            {(item: () => CheckboxGroupItem) => (
              <CheckboxRoot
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
    </CheckboxGroupPrimitive>
  );

  return (
    <Provider token={CheckboxGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

export { CheckboxGroup, CheckboxGroupContext };
export type { CheckboxGroupItem, CheckboxGroupProps };
