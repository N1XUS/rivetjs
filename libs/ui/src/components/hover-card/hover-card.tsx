import { focusableProps } from "@rivetjs/cdk/focusable";
import { mergeProps } from "@rivetjs/cdk/interactions/merge-props";
import { OverlayArrow } from "@rivetjs/cdk/overlay-arrow";
import type { OverlayArrowProps } from "@rivetjs/cdk/overlay-arrow";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { PreviewTrigger } from "@rivetjs/cdk/preview-trigger";
import type { PreviewTriggerProps } from "@rivetjs/cdk/preview-trigger";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { hoverCardVariants } from "../../../styles/src/components/hover-card/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

const SLOTS = hoverCardVariants();

/** Props of the root, which holds what opens the card and the card itself. */
interface HoverCardRootProps extends Omit<PreviewTriggerProps, "delay"> {
  /** How long the pointer has to rest before the card opens, in milliseconds. @default 700 */
  openDelay?: number;
  /** How long the card stays after pointer and focus have left, in milliseconds. @default 300 */
  closeDelay?: number;
  /** The `HoverCard.Trigger`, then its `HoverCard.Content`. */
  children?: Content;
}

/**
 * A card that shows more about a name or a link while the pointer rests on it, while it has the focus, or
 * after a long press.
 */
const HoverCardRoot = (props: HoverCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "closeDelay", "openDelay"]);
  return (
    <PreviewTrigger {...rest} delay={local.openDelay ?? 700} closeDelay={local.closeDelay ?? 300}>
      {local.children}
    </PreviewTrigger>
  );
};

/** Props of what the card tells more about. */
interface HoverCardTriggerProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The name, the avatar or the word that the card tells more about. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the trigger that is drawn as a `span`, the default. */
type HoverCardTriggerSpanProps = HoverCardTriggerProps &
  Omit<JSX.IntrinsicElements["span"], keyof HoverCardTriggerProps>;

/** What the pointer rests on. Tab reaches it too, so that the card opens without a mouse. */
const HoverCardTrigger = <E extends keyof JSX.IntrinsicElements = "span">(
  props: HoverCardTriggerProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as HoverCardTriggerSpanProps, ["children", "class"]);
  // Not `Focusable`: its check in development warns falsely inside of inert parts of the page.
  const merged = mergeProps({ tabIndex: 0 }, focusableProps({}), rest as Record<string, unknown>);
  /** The class of the trigger, ours and the app's together. */
  const cls = () => composeSlotClassName(SLOTS.trigger, local.class);

  if (merged.render)
    return (
      <dom.span class={cls()} data-slot="hover-card-trigger" role="button" {...merged}>
        {local.children}
      </dom.span>
    );

  // A plain element: `ref`, which places the card, would be lost on a resumed page inside the props of `dom.span`.
  return (
    <span
      class={cls()}
      data-slot="hover-card-trigger"
      role="button"
      {...(merged as JSX.IntrinsicElements["span"])}
      ref={merged.ref as never}
    >
      {local.children}
    </span>
  );
};

/** Props of the card, which also say on which side it opens: above by default, 8 px away. */
interface HoverCardContentProps extends Omit<
  PopoverPrimitiveProps,
  "children" | "isOpen" | "defaultOpen" | "onOpenChange" | "triggerRef" | "motion" | "drillIn"
> {
  /** What stands in this part, in your order. */
  children?: Content;
  /**
   * The card comes out of its trigger and goes back into it, with every part that is marked with the same
   * `data-shared` name in the trigger and in the card. `false`: a short fade, as styles alone can do it. Read
   * once.
   * @default true
   */
  isAnimated?: boolean;
}

/** The card itself. The pointer can move into it, so it may hold links. Name it with `aria-label`. */
const HoverCardContent = (props: HoverCardContentProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "offset", "placement"]);
  /** Our class and the one of the app, which may depend on the state of the card. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, SLOTS.content()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  const motion = local.isAnimated === false ? undefined : attachPanelMotion;
  return (
    <PopoverPrimitive
      data-slot="hover-card-content"
      {...rest}
      class={cls as never}
      motion={motion}
      offset={local.offset ?? 8}
      placement={local.placement ?? "top"}
    >
      {local.children}
    </PopoverPrimitive>
  );
};

/** Props of the arrow that points from the card to its trigger. */
type HoverCardArrowProps = Omit<OverlayArrowProps, "children" | "class"> & {
  /** A tip of yours in place of ours. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Our tip: a triangle of 12 by 8 px in the color of the card. */
const ARROW_STYLE = {
  display: "block",
  width: "12px",
  height: "12px",
  background: "var(--overlay)",
  "clip-path": "polygon(0 0, 100% 0, 50% 66.667%)",
};

/** The arrow that points from the card to its trigger, on whichever side the card opens. */
const HoverCardArrow = (props: HoverCardArrowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The tip of the app, or ours when there is none. */
  const arrow = () =>
    local.children !== undefined ? (
      local.children
    ) : (
      <span aria-hidden="true" data-slot="hover-card-arrow-tip" style={ARROW_STYLE} />
    );
  return (
    <OverlayArrow
      data-slot="hover-card-arrow"
      {...rest}
      class={composeSlotClassName(SLOTS.arrow, local.class)}
    >
      {arrow()}
    </OverlayArrow>
  );
};

export { HoverCardRoot, HoverCardTrigger, HoverCardContent, HoverCardArrow };
export type {
  HoverCardRootProps,
  HoverCardTriggerProps,
  HoverCardTriggerSpanProps,
  HoverCardContentProps,
  HoverCardArrowProps,
};
