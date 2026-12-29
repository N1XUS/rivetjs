import { isHidden } from "@rivetjs/cdk/collections/hidden";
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
import { SurfaceContext } from "../surface/index.ts";
import { ComboBoxContext } from "./combo-box-context.ts";
import { slotsOf } from "./slots.ts";
import { ComboBoxChosenTitle } from "./tags.tsx";

/** The ground the parts in the panel stand on. */
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the panel with the list, which opens at the field. */
export interface ComboBoxPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel, as a rule a `ListBox` with the options. */
  children: Content;
  /**
   * The panel comes out of the field and goes back into it. `false`: a short fade, as styles alone can do it.
   * Read once.
   * @default `isAnimated` of the ComboBox, else true
   */
  isAnimated?: boolean;
}

/** The panel with the list. It comes out of the field, below it unless `placement` says otherwise. */
export const ComboBoxPopover = (props: ComboBoxPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(ComboBoxContext);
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
  /** Tells whether the list closes when the focus goes there. Not on the way from its title back to the input. */
  const closesFor = (element: Element): boolean =>
    element.getAttribute("aria-expanded") !== "true" &&
    (rest.shouldCloseOnInteractOutside?.(element) ?? true);
  /** The panel, made inside the provider: a `Card` or an `Accordion` in it knows it is on a surface. */
  const content = () =>
    only ? (
      <PopoverPrimitive
        {...(rest as PopoverPrimitiveProps)}
        class={cls as never}
        data-slot="combo-box-popover"
        motion={motion}
        placement={local.placement ?? "bottom"}
        shouldCloseOnInteractOutside={closesFor}
      >
        <ComboBoxChosenTitle only={only} />
        {local.children}
      </PopoverPrimitive>
    ) : (
      <PopoverPrimitive
        {...(rest as PopoverPrimitiveProps)}
        class={cls as never}
        data-slot="combo-box-popover"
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
