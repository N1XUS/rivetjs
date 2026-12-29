// Ported from HeroUI v3.2.6 packages/react/src/components/popover/popover.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Dialog as DialogPrimitive, DialogTrigger as PopoverTriggerPrimitive } from "@rivetjs/cdk/dialog";
import type { DialogProps as DialogPrimitiveProps, DialogTriggerProps } from "@rivetjs/cdk/dialog";
import { Heading as HeadingPrimitive } from "@rivetjs/cdk/heading";
import type { HeadingProps as HeadingPrimitiveProps } from "@rivetjs/cdk/heading";
import { Pressable as PressablePrimitive } from "@rivetjs/cdk/interactions/pressable";
import { OverlayArrow } from "@rivetjs/cdk/overlay-arrow";
import type { OverlayArrowProps } from "@rivetjs/cdk/overlay-arrow";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { renderSlot } from "@rivetjs/runtime/slot";
import type { DialogRenderProps } from "@rivetjs/cdk/dialog";

import type { PopoverVariants } from "../../../styles/src/components/popover/index.ts";
import { popoverVariants } from "../../../styles/src/components/popover/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { portalTheme } from "../../utils/portal-theme.ts";

/** What the popover tells its parts. Empty for parts that stand outside of a `Popover`. */
type PopoverContext = {
  /** Set inside of a `Popover`: parts outside of one take only the classes of the app. */
  inPopover?: boolean;
};

/** Connects the popover with the parts inside. */
const PopoverContext = createContext<PopoverContext>({});

/** The functions that give the class of each part. */
type PopoverSlots = ReturnType<typeof popoverVariants>;
let SLOTS: PopoverSlots | undefined;
/** The classes for a part, `undefined` outside of a `Popover`. */
const slotsOf = (context: PopoverContext): PopoverSlots | undefined =>
  context.inPopover ? (SLOTS ??= popoverVariants()) : undefined;

const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };
const ROOT_CONTEXT: PopoverContext = { inPopover: true };
/**
 * Set by a `Popover.Content` that has made the dialog, so that a `Popover.Dialog` inside does not make a
 * second.
 */
const FoldedDialogContext = createContext<DialogRenderProps | null>(null);

/** Props of the root, which holds what opens the panel and the panel itself. */
type PopoverRootProps = DialogTriggerProps;

/** A panel beside a button that opens it. The first child is the button, then follows a `Popover.Content`. */
const PopoverRoot = (props: PopoverRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children"]);
  /** The popover itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <PopoverTriggerPrimitive data-slot="popover-root" {...rest}>
      {local.children}
    </PopoverTriggerPrimitive>
  );

  return (
    <Provider token={PopoverContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of the panel, which also say on which side of the button it opens. */
interface PopoverContentProps
  extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn">, PopoverVariants {
  /**
   * The panel comes out of its button and goes back into it. `false`: a short fade, as styles alone can do
   * it. Read once.
   * @default true
   */
  isAnimated?: boolean;
  /**
   * What stands in the panel, or a function that gets `close` and returns it. The function needs the dialog,
   * so it does not work with `dialog={false}`.
   */
  children?: Content | ((opts: DialogRenderProps) => Content);
  /**
   * Whether the panel makes its dialog itself. `false` when you write a `Popover.Dialog` of your own, for a
   * class or a name of its own.
   * @default true
   */
  dialog?: boolean;
  /**
   * A heading above the content, which also names the dialog for screen readers. Only while the panel makes
   * its dialog.
   */
  title?: Content;
}

/** The panel that opens beside the button. It closes on Escape and on a press outside. */
const PopoverContent = (props: PopoverContentProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "dialog", "isAnimated", "title"]);
  const context = useContext(PopoverContext);
  /** Our class and the one of the app, which may depend on the state of the panel. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.base()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  const children = local.children;
  const title = local.title;
  /** What stands in the dialog that we make: the heading of `title`, then your children. */
  const body = (renderProps: DialogRenderProps): Content => (
    <Provider token={FoldedDialogContext} value={renderProps}>
      {title !== undefined && <PopoverHeading>{title}</PopoverHeading>}
      {renderSlot(children, renderProps)}
    </Provider>
  );
  const folded = local.dialog !== false;
  /** What stands in the panel: the dialog that we make, or your children as they are. */
  const inner = (): Content =>
    folded ? (
      <DialogPart>{body}</DialogPart>
    ) : (
      <Provider token={FoldedDialogContext} value={null}>
        {children as Content}
      </Provider>
    );
  const motion = local.isAnimated === false ? undefined : attachPanelMotion;
  /** The panel itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <PopoverPrimitive {...rest} class={cls as never} motion={motion}>
      {inner()}
    </PopoverPrimitive>
  );

  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of the arrow that points from the panel to its button. */
type PopoverArrowProps = Omit<OverlayArrowProps, "children"> & {
  /**
   * A tip of yours in place of ours. Give it `data-slot="popover-overlay-arrow"`, so that it turns with the
   * side.
   */
  children?: Content;
};

/** Our tip: a triangle of 12 by 8 px in the color of the panel. */
const ARROW_STYLE = {
  display: "block",
  width: "12px",
  height: "12px",
  background: "var(--overlay)",
  "clip-path": "polygon(0 0, 100% 0, 50% 66.667%)",
};

/** The arrow that points from the panel to its button, on whichever side the panel opens. */
const PopoverArrow = (props: PopoverArrowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The tip of the app, or ours when there is none. */
  const arrow = () =>
    local.children !== undefined ? (
      local.children
    ) : (
      <span aria-hidden="true" data-slot="popover-overlay-arrow" style={ARROW_STYLE} />
    );

  return (
    <OverlayArrow data-slot="popover-overlay-arrow-group" {...rest} class={local.class}>
      {arrow()}
    </OverlayArrow>
  );
};

/** Props of the dialog inside the panel. */
type PopoverDialogProps = Omit<DialogPrimitiveProps, "children" | "class"> & {
  /** What stands in the dialog, or a function that gets `close` and returns it. */
  children: DialogPrimitiveProps["children"];
  /** Added to our classes, and wins over them. */
  class?: string;
};

/**
 * The dialog inside the panel, for a `Popover.Content` with `dialog={false}`. In another one it draws only
 * its children, without its class and attributes.
 */
const PopoverDialog = (props: PopoverDialogProps): JSX.Element => {
  const folded = useContext(FoldedDialogContext);
  return folded ? (renderSlot(props.children, folded) as JSX.Element) : <DialogPart {...props} />;
};

/** The dialog itself, both for a `Popover.Dialog` of yours and for the one that the panel makes. */
const DialogPart = (props: PopoverDialogProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(PopoverContext);
  /** The class of the dialog, ours and the app's together. */
  const classOf = () => composeSlotClassName(slotsOf(context)?.dialog, local.class) ?? "";
  const cls = hasLiveProp(local, ["class"]) ? () => classOf() : classOf();

  return (
    <DialogPrimitive data-slot="popover-dialog" {...rest} class={cls as never}>
      {local.children}
    </DialogPrimitive>
  );
};

/** Props of the element that opens the panel. */
interface PopoverTriggerProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What people press, such as an avatar or a card. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the trigger that is drawn as a `div`, the default. */
type PopoverTriggerDivProps = PopoverTriggerProps &
  Omit<JSX.IntrinsicElements["div"], keyof PopoverTriggerProps>;

/** Opens the panel from something that is no button, such as an avatar. Screen readers call it a button. */
const PopoverTrigger = <E extends keyof JSX.IntrinsicElements = "div">(
  props: PopoverTriggerProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PopoverTriggerDivProps, ["children", "class"]);
  const context = useContext(PopoverContext);

  return (
    <PressablePrimitive>
      {(pressProps: Record<string, unknown>) => (
        <dom.div
          class={composeSlotClassName(slotsOf(context)?.trigger, local.class)}
          data-slot="popover-trigger"
          role="button"
          {...pressProps}
          {...rest}
          ref={pressProps.ref as never}
        >
          {local.children}
        </dom.div>
      )}
    </PressablePrimitive>
  );
};

/** Props of the heading, which also names the dialog for screen readers. */
type PopoverHeadingProps = HeadingPrimitiveProps & {};

/** The title of the panel, which also names the dialog for screen readers. */
const PopoverHeading = (props: PopoverHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(PopoverContext);

  return (
    <HeadingPrimitive
      slot="title"
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.heading, local.class)}
    >
      {local.children}
    </HeadingPrimitive>
  );
};

export { PopoverRoot, PopoverTrigger, PopoverDialog, PopoverArrow, PopoverContent, PopoverHeading };

export type {
  PopoverRootProps,
  PopoverTriggerProps,
  PopoverTriggerDivProps,
  PopoverDialogProps,
  PopoverArrowProps,
  PopoverContentProps,
  PopoverHeadingProps,
};
