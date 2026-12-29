// Ported from HeroUI v3.2.6 packages/react/src/components/autocomplete/autocomplete.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Autocomplete as AutocompletePrimitive } from "@rivetjs/cdk/autocomplete";
import { isHidden } from "@rivetjs/cdk/collections/hidden";
import type { AutocompleteProps as AutocompletePrimitiveProps } from "@rivetjs/cdk/autocomplete";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { useContext } from "@rivetjs/reactivity";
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
import { AutocompleteContext, slotsOf } from "./context.ts";

const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the panel: its place, and what stands in it. */
interface AutocompletePopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** The search field and the list, as a rule in an `Autocomplete.Filter`. */
  children: Content;
  /**
   * The panel comes out of the field and goes back into it. `false`: a short fade, as styles alone can do it. Read once.
   * @default `isAnimated` of the Autocomplete, else true
   */
  isAnimated?: boolean;
}

/** The panel under the field. It is as wide as the trigger. */
const AutocompletePopover = (props: AutocompletePopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(AutocompleteContext);
  // Only the options count while the field collects them.
  const only = isHidden() ? undefined : context.only;
  const field = useContext(ListMotionContext);
  const motion = (local.isAnimated ?? field.isAnimated) === false ? undefined : attachPanelMotion;
  const triggerRef = context.triggerRef;
  /** The class of this part, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.popover()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The panel, made in the provider because JSX makes its elements at once. */
  const content = () =>
    only ? (
      <PopoverPrimitive
        {...(rest as PopoverPrimitiveProps)}
        class={cls as never}
        data-slot="autocomplete-popover"
        motion={motion}
        placement={local.placement ?? "bottom"}
        triggerRef={triggerRef}
      >
        <ChosenTitle only={only} />
        {local.children}
      </PopoverPrimitive>
    ) : (
      <PopoverPrimitive
        {...(rest as PopoverPrimitiveProps)}
        class={cls as never}
        data-slot="autocomplete-popover"
        motion={motion}
        placement={local.placement ?? "bottom"}
        triggerRef={triggerRef}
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

/** Props of the part that filters: `filter` says whether an option fits what was typed. */
interface AutocompleteFilterProps<T = object> extends AutocompletePrimitiveProps<T> {}

/** Connects the search field with the list: the focus stays in the field, and the arrow keys walk through the options. */
const AutocompleteFilter = <T = object,>(props: AutocompleteFilterProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as AutocompleteFilterProps, ["children", "filter"]);
  const { only } = useContext(AutocompleteContext);
  /** Finds what is typed among the rows that may be seen. */
  const filter: AutocompleteFilterProps["filter"] = (text, input, option) =>
    (only?.()?.keys.has(option.key) ?? true) && (local.filter?.(text, input, option) ?? true);
  return (
    <AutocompletePrimitive
      data-slot="autocomplete-filter"
      {...(rest as AutocompletePrimitiveProps)}
      filter={only || local.filter ? filter : undefined}
    >
      {local.children}
    </AutocompletePrimitive>
  );
};

/** Props of one option, those of `ListBox.Item`. */
interface AutocompleteItemProps<T extends object = object> extends ListBoxItemRootProps<T> {}

/** One option with its check mark. The text it is searched by is its own text, unless `textValue` says another. */
const AutocompleteItem = ListBoxItemWithIndicator as <T extends object = object>(
  props: AutocompleteItemProps<T>,
) => JSX.Element;

export { AutocompletePopover, AutocompleteFilter, AutocompleteItem };
export type { AutocompletePopoverProps, AutocompleteFilterProps, AutocompleteItemProps };
