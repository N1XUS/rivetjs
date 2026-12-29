import { Button } from "@rivetjs/cdk/button";
import { OverlayTriggerStateContext } from "@rivetjs/cdk/dialog";
import { Heading } from "@rivetjs/cdk/heading";
import type { OverlayTriggerState } from "@rivetjs/cdk/state/overlays";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CloseButton } from "../close-button/index.ts";
import { stateClass } from "../../utils/state-class.tsx";
import { SheetContext, slotsOf } from "./context.ts";
import type {
  SheetBodyProps,
  SheetCloseProps,
  SheetCloseTriggerProps,
  SheetFooterProps,
  SheetHandleProps,
  SheetHeaderProps,
  SheetHeadingProps,
  SheetPartDivProps,
} from "./props.ts";
import { cycleSheetSnap } from "./sheet-state.ts";

// @rivet-class-resolvers slotsOf

/** The block at the top of the sheet, for a heading and a line below it. */
export const SheetHeader = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SheetHeaderProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SheetPartDivProps, ["children", "class"]);
  const context = useContext(SheetContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.header, local.class)}
      data-slot="sheet-header"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The block between header and footer, the one that scrolls. At its end a finger takes the sheet along. */
export const SheetBody = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SheetBodyProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SheetPartDivProps, ["children", "class"]);
  const context = useContext(SheetContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.body, local.class)}
      data-slot="sheet-body"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The block at the bottom, where the buttons stand. */
export const SheetFooter = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SheetFooterProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SheetPartDivProps, ["children", "class"]);
  const context = useContext(SheetContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.footer, local.class)}
      data-slot="sheet-footer"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The heading, which also names the dialog for screen readers. */
export const SheetHeading = (props: SheetHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SheetContext);
  return (
    <Heading
      class={composeSlotClassName(slotsOf(context)?.heading, local.class as string | undefined)}
      data-slot="sheet-heading"
      slot="title"
      {...rest}
    >
      {local.children}
    </Heading>
  );
};

/** The bar at the edge that shows people that the sheet can be moved. A press takes it to the next snap point. */
export const SheetHandle = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SheetHandleProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SheetPartDivProps & SheetHandleProps, [
    "children",
    "class",
    "preventCycle",
  ]);
  const context = useContext(SheetContext);
  const state = context.state;
  const overlay = useContext(OverlayTriggerStateContext) as OverlayTriggerState | null | undefined;
  const canCycle = !local.preventCycle;
  return (
    <dom.div
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.handle, local.class)}
      data-slot="sheet-handle"
      onClick={() => {
        if (canCycle && state) cycleSheetSnap(state, overlay);
      }}
      {...rest}
    >
      <div data-slot="sheet-handle-bar" />
    </dom.div>
  );
};

/** A button of yours that closes the sheet. A plain one without a look of ours. */
export const SheetClose = (props: SheetCloseProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SheetContext);
  const cls = stateClass(local, () => slotsOf(context)?.close());
  return (
    <Button class={cls} data-slot="sheet-close" slot="close" {...rest}>
      {local.children}
    </Button>
  );
};

/** The round button that closes the sheet, a cross unless you give it children. */
export const SheetCloseTrigger = (props: SheetCloseTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(SheetContext);
  /** Our classes, in a function of this file: the build cannot see that an imported one takes no class. */
  const slots = () => slotsOf(context);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () => composeTwRenderProps(local.class as never, slots()?.closeTrigger()) as string;
  const cls = hasLiveProp(local, ["class"]) ? (state: unknown) => renderClass(classOf(), state) : classOf();
  return <CloseButton class={cls as never} data-slot="sheet-close-trigger" slot="close" {...rest} />;
};
