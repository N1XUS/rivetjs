// Ported from HeroUI v3.2.6 packages/react/src/components/select/select.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Select as SelectPrimitive } from "@rivetjs/cdk/select/parts";
import type { SelectPartsProps, SelectPartsRenderProps } from "@rivetjs/cdk/select/parts";
import { Provider } from "@rivetjs/runtime/dom";
import { signal } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { DEV } from "#dev";

import type { SelectVariants } from "../../../styles/src/components/select/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { accessorIfLive, hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ListMotionContext, motionOf } from "../../utils/motion-context.ts";
import { LabelRoot } from "../label/label.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import { createTagMarks, takesSeveral } from "../../utils/selected-tags/keys.ts";
import type { ChosenOnly } from "../../utils/selected-tags/index.ts";
import { SelectContext, slotsOf } from "./context.ts";
import { SelectPopover } from "./popover.tsx";
import { SelectIndicator, SelectTrigger, SelectValue } from "./trigger.tsx";

/** Props of the whole field: what can be chosen, what is chosen, and what happens on a change. */
export type SelectRootProps<M extends "single" | "multiple" = "single", T extends object = object> = Omit<
  SelectPartsProps<M>,
  "children"
> &
  SelectVariants & {
    /** Called after the choice was cleared, by the clear button or by its key. */
    onClear?: () => void;
    /**
     * The words over the field. With it (or `items`) the root makes trigger, panel and list itself, and
     * `children` are only the options.
     */
    label?: Content;
    /**
     * `false` turns all motion off: the panel that comes out of the field, the value that changes, the
     * options that move to their new places, the mark under the pointer. `true` also lets options written by
     * hand move when some come or go. The panel and the value read it once.
     * @default true, options only for `items` of the list
     */
    isAnimated?: boolean;
  } & (
    | {
        /** Left out: the options stand in `children`. */
        items?: undefined;
        /** The parts of the field in your order, or with `label` only the options. */
        children?: SelectPartsProps<M>["children"];
      }
    | {
        /**
         * The options as data. The root then makes trigger, panel and list itself. Ignored when `children`
         * are parts.
         */
        items: Iterable<T>;
        /** Gives the `Select.Item` for one entry of `items`. */
        children?: (item: T) => Content;
      }
  );

/** The whole field. It keeps what is chosen, and knows whether the list is open. */
export function SelectRoot<M extends "single" | "multiple" = "single", T extends object = object>(
  props: SelectRootProps<M, T>,
): JSX.Element {
  const [local, rest] = splitLive(props as SelectRootProps, [
    "children",
    "class",
    "fullWidth",
    "isAnimated",
    "isDisabled",
    "items",
    "label",
    "onClear",
    "variant",
  ]);
  const isMultiple = takesSeveral(rest);
  const only = isMultiple ? signal<ChosenOnly | null>(null) : undefined;
  const marks = isMultiple ? createTagMarks() : undefined;
  const contextValue: SelectContext = hasLiveProp(local, ["fullWidth", "variant", "isDisabled"])
    ? {
        inSelect: true,
        only,
        marks,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
        /** Read by the parts when asked: whether the field can be opened now. */
        get isDisabled() {
          return local.isDisabled;
        },
        onClear: local.onClear,
      }
    : {
        inSelect: true,
        only,
        marks,
        fullWidth: local.fullWidth,
        variant: local.variant,
        isDisabled: local.isDisabled,
        onClear: local.onClear,
      };
  /** The class of the field, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(contextValue)?.base()) as
      string | ((v: SelectPartsRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "fullWidth", "variant"])
    ? (values: SelectPartsRenderProps) => renderClass(classOf(), values)
    : classOf();
  // Parts as children win over `items`. Decided once: a later change of either does not switch the form.
  const compound = local.items !== undefined && isSlot(local.children);
  if (DEV && compound) DEV.itemsIgnored("Select");
  const auto = !compound && (local.label !== undefined || local.items !== undefined);
  /** The field with its parts, made inside the providers because JSX makes its elements at once. */
  const content = () => (
    <SelectPrimitive
      data-slot="select"
      {...(rest as SelectPartsProps)}
      class={cls as never}
      isDisabled={local.isDisabled}
    >
      {auto ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          <SelectTrigger>
            <SelectValue />
            <SelectIndicator />
          </SelectTrigger>
          <SelectPopover>
            <ListBoxRoot items={accessorIfLive(local, "items") as Iterable<object> | undefined}>
              {local.children as never}
            </ListBoxRoot>
          </SelectPopover>
        </>
      ) : (
        (local.children as SelectPartsProps["children"])
      )}
    </SelectPrimitive>
  );

  return (
    <Provider token={SelectContext} value={contextValue}>
      <Provider token={ListMotionContext} value={motionOf(local, false)}>
        {content()}
      </Provider>
    </Provider>
  );
}
