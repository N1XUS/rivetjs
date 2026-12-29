// Ported from HeroUI v3.2.6 packages/react/src/components/select/select.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { SelectableCollectionContext } from "@rivetjs/cdk/autocomplete";
import { isHidden } from "@rivetjs/cdk/collections/hidden";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ListMotionContext } from "../../utils/motion-context.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { ListBoxItemWithIndicator, type ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { ChosenTitle } from "../../utils/selected-tags/index.ts";
import { SelectContext, slotsOf } from "./context.ts";
import type { Node as ListNode } from "@rivetjs/cdk/collections/types";

const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the panel with the list, which opens at the field. */
export interface SelectPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel, as a rule a `ListBox` with the options. */
  children: Content;
  /**
   * The panel comes out of the field and goes back into it. `false`: a short fade, as styles alone can do it.
   * Read once.
   * @default `isAnimated` of the Select, else true
   */
  isAnimated?: boolean;
}

/** Lets the list keep only the rows that were chosen when the counter was pressed. */
const onlyThese = (only: NonNullable<SelectContext["only"]>) => ({
  /** Lets through what the list is narrowed to, or everything. */
  filter: (_text: string, option: Pick<ListNode<unknown>, "key">): boolean =>
    only()?.keys.has(option.key) ?? true,
});

/** The panel with the list. It comes out of the field, below it unless `placement` says otherwise. */
export const SelectPopover = (props: SelectPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(SelectContext);
  // Only the options count while the field collects them.
  const only = isHidden() ? undefined : context.only;
  const field = useContext(ListMotionContext);
  const motion = (local.isAnimated ?? field.isAnimated) === false ? undefined : attachPanelMotion;
  /** The class of the panel, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.popover()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The panel, made inside the provider: a `Card` or an `Accordion` in it knows it is on a surface. */
  const content = () =>
    only ? (
      <PopoverPrimitive
        {...(rest as PopoverPrimitiveProps)}
        class={cls as never}
        data-slot="select-popover"
        motion={motion}
        placement={local.placement ?? "bottom"}
      >
        <ChosenTitle only={only} />
        <Provider token={SelectableCollectionContext} value={onlyThese(only)}>
          {untrack(() => local.children)}
        </Provider>
      </PopoverPrimitive>
    ) : (
      <PopoverPrimitive
        {...(rest as PopoverPrimitiveProps)}
        class={cls as never}
        data-slot="select-popover"
        motion={motion}
        placement={local.placement ?? "bottom"}
      >
        {local.children}
      </PopoverPrimitive>
    );

  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of one option of the list. */
export interface SelectItemProps<T extends object = object> extends ListBoxItemRootProps<T> {}

/** One option with the mark of what is chosen. Its text for typing ahead comes from plain text children. */
export const SelectItem = ListBoxItemWithIndicator as <T extends object = object>(
  props: SelectItemProps<T>,
) => JSX.Element;
