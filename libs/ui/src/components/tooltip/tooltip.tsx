// Ported from HeroUI v3.2.6 packages/react/src/components/tooltip/tooltip.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { mergeProps } from "@rivetjs/cdk/interactions/merge-props";
import { focusableProps } from "@rivetjs/cdk/focusable";
import { OverlayArrow } from "@rivetjs/cdk/overlay-arrow";
import type { OverlayArrowProps } from "@rivetjs/cdk/overlay-arrow";
import {
  Tooltip as TooltipPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive,
  TooltipTriggerStateContext,
} from "@rivetjs/cdk/tooltip";
import type {
  TooltipProps as TooltipPrimitiveProps,
  TooltipRenderProps,
  TooltipTriggerComponentProps,
} from "@rivetjs/cdk/tooltip";
import { createContext, signal, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { renderSlot } from "@rivetjs/runtime/slot";

import type { TooltipVariants } from "../../../styles/src/components/tooltip/index.ts";
import { tooltipVariants } from "../../../styles/src/components/tooltip/index.ts";
import { useCSSVariable } from "../../hooks/use-css-variable.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { parseCSSTime } from "../../utils/css.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { loadTooltipMotion, moveTooltip } from "./tooltip-motion.ts";

/** What the tooltip tells its parts. Empty for parts that stand outside of a `Tooltip`. */
type TooltipContext = {
  /** Set inside of a `Tooltip`: parts outside of one take only the classes of the app. */
  inTooltip?: boolean;
};

/** Connects the tooltip with the parts inside. */
const TooltipContext = createContext<TooltipContext>({});

/** The functions that give the class of each part. */
type TooltipSlots = ReturnType<typeof tooltipVariants>;
let SLOTS: TooltipSlots | undefined;
/** The classes for a part, `undefined` outside of a `Tooltip`. */
const slotsOf = (context: TooltipContext): TooltipSlots | undefined =>
  context.inTooltip ? (SLOTS ??= tooltipVariants()) : undefined;

const ROOT_CONTEXT: TooltipContext = { inTooltip: true };

/** Props of the scope around everything that stands in a `Tooltip`. */
type TooltipAnimationScopeProps = {
  /** The trigger and the content of the tooltip. */
  children: Content;
  /** Leaves the decision to the cdk, which shows the next tooltip without motion. */
  shouldSkipAnimation?: boolean;
};

/**
 * Keeps the motion when one tooltip follows another quickly. The cdk would leave out `data-entering` and
 * `data-exiting` then, and our styles need both.
 */
const TooltipAnimationScope = (props: TooltipAnimationScopeProps): JSX.Element => {
  const state = useContext(TooltipTriggerStateContext);
  const children = props.children;

  if (!state || props.shouldSkipAnimation) return renderSlot(children) as JSX.Element;

  const scoped = { ...state, shouldSkipAnimation: signal(false) };
  return (
    <Provider token={TooltipTriggerStateContext} value={scoped}>
      {children}
    </Provider>
  );
};

/** Props of the root, which holds the trigger and the tooltip. */
type TooltipRootProps = TooltipTriggerComponentProps & {
  /** Shows a tooltip without motion when it follows another one quickly. @default false */
  shouldSkipAnimation?: boolean;
};

/** A short text beside an element, on hover and on keyboard focus. The first child is what one points at. */
const TooltipRoot = (props: TooltipRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "closeDelay", "delay", "shouldSkipAnimation"]);

  const cssDelay = useCSSVariable("--tooltip-delay");
  const cssCloseDelay = useCSSVariable("--tooltip-close-delay");

  const resolvedDelay = local.delay ?? parseCSSTime(cssDelay);
  const resolvedCloseDelay = local.closeDelay ?? parseCSSTime(cssCloseDelay);
  const shouldSkipAnimation = local.shouldSkipAnimation ?? false;
  const children = local.children;

  /** The trigger and the tooltip, made inside of the provider so that the parts find the context. */
  const content = () => (
    <TooltipTriggerPrimitive
      closeDelay={resolvedCloseDelay}
      data-slot="tooltip-root"
      delay={resolvedDelay}
      {...rest}
    >
      <TooltipAnimationScope shouldSkipAnimation={shouldSkipAnimation}>{children}</TooltipAnimationScope>
    </TooltipTriggerPrimitive>
  );

  return (
    <Provider token={TooltipContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of the box with the text, which also say on which side it opens. */
interface TooltipContentProps extends Omit<TooltipPrimitiveProps, "children" | "motion">, TooltipVariants {
  /**
   * The tooltip comes from its button, and slides to the next one when that takes over. `false`: a short fade,
   * as styles alone can do it. Read once.
   * @default true
   */
  isAnimated?: boolean;
  /** Makes room for a `Tooltip.Arrow` between the tooltip and its button. @default false */
  showArrow?: boolean;
  /** The text of the tooltip, and the arrow if there is one. */
  children: Content;
}

/** The box with the text. It opens in the overlay layer and closes on Escape. */
const TooltipContent = (props: TooltipContentProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "offset", "showArrow"]);
  const context = useContext(TooltipContext);
  const offset = local.offset || (local.showArrow ? 7 : 3);
  /** Our class with the one of the app, which can be a function of the state. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.base()) as
      string | ((v: TooltipRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: TooltipRenderProps) => renderClass(classOf(), values)
    : classOf();

  const motion = local.isAnimated === false ? undefined : moveTooltip;
  if (motion) void loadTooltipMotion();
  return (
    <TooltipPrimitive {...rest} class={cls as never} motion={motion} offset={offset}>
      {local.children}
    </TooltipPrimitive>
  );
};

/** Props of the arrow, which also takes what the cdk arrow takes. */
type TooltipArrowProps = Omit<OverlayArrowProps, "children"> & {
  /** A shape of yours, with `data-slot="overlay-arrow"` on it so that it turns with the side. @default a tip */
  children?: Content;
};

/** Our tip: a triangle in the upper 8 px of a box of 12 px. */
const ARROW_STYLE = {
  display: "block",
  width: "12px",
  height: "12px",
  background: "var(--overlay)",
  "clip-path": "polygon(0 0, 100% 0, 50% 66.667%)",
};

/** The small tip that points from the tooltip to its button. Use it with `showArrow` on the content. */
const TooltipArrow = (props: TooltipArrowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The shape of the app, or our tip. */
  const arrow = () =>
    local.children !== undefined ? (
      local.children
    ) : (
      <span aria-hidden="true" data-slot="overlay-arrow" style={ARROW_STYLE} />
    );

  return (
    <OverlayArrow data-slot="tooltip-arrow" {...rest} class={local.class}>
      {arrow()}
    </OverlayArrow>
  );
};

/** Props of our own for an element that is no button and still opens a tooltip. */
interface TooltipTriggerProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What one points at to see the tooltip. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the trigger, together with everything a `div` takes. */
type TooltipTriggerDivProps = TooltipTriggerProps &
  Omit<JSX.IntrinsicElements["div"], keyof TooltipTriggerProps>;

/** Something that is no button, such as an icon, made able to take the focus and open the tooltip. */
const TooltipTrigger = <E extends keyof JSX.IntrinsicElements = "div">(
  props: TooltipTriggerProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as TooltipTriggerDivProps, ["children", "class"]);
  const context = useContext(TooltipContext);
  // Not the `Focusable` component of the cdk: its check in development warns by mistake behind an open modal.
  const focusable = focusableProps({});
  const merged = mergeProps(focusable, rest as Record<string, unknown>);
  /** Our class with the one of the app. */
  const cls = () => composeSlotClassName(slotsOf(context)?.trigger, local.class);

  if (merged.render)
    return (
      <dom.div class={cls()} data-slot="tooltip-trigger" role="button" {...merged}>
        {local.children}
      </dom.div>
    );

  // The ref stands as an attribute: inside of a spread it would be lost on a page from the server.
  return (
    <div
      class={cls()}
      data-slot="tooltip-trigger"
      role="button"
      {...(merged as JSX.IntrinsicElements["div"])}
      ref={merged.ref as never}
    >
      {local.children}
    </div>
  );
};

export { TooltipRoot, TooltipTrigger, TooltipContent, TooltipArrow };

export type {
  TooltipRootProps,
  TooltipArrowProps,
  TooltipContentProps,
  TooltipTriggerProps,
  TooltipTriggerDivProps,
};
