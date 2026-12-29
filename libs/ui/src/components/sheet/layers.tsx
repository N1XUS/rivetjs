import { Modal, ModalOverlay } from "@rivetjs/cdk/modal";
import type { ModalRenderProps } from "@rivetjs/cdk/modal";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import { overlayMotion } from "../../utils/overlay-motion.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { stateClass } from "../../utils/state-class.tsx";
import { childrenOf } from "./children-of.ts";
import { SheetContext, slotsFor } from "./context.ts";
import { ModelessSheet } from "./modeless.tsx";
import { letBackdropLeave } from "./open-state.ts";
import type { SheetBackdropProps, SheetContentProps } from "./props.ts";
import { firstSnapIndex } from "./sheet-state.ts";
import type { SheetState } from "./sheet-state.ts";

/** How dark the page is at the snap point the sheet opens at. From then on the drag writes it. */
const firstShade = (state: SheetState | undefined): Record<string, string> | undefined => {
  if (!state?.snapPoints) return undefined;
  const darkFrom = state.fadeFromIndex ?? state.snapPoints.length - 1;
  return { "--sheet-backdrop-opacity": firstSnapIndex(state) >= darkFrom ? "1" : "0" };
};

/** The layer over the page. A press on it closes the sheet. With `isModal={false}` only its children are drawn. */
export const SheetBackdrop = (props: SheetBackdropProps): JSX.Element => {
  overlayMotion();
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "variant", "style", "onExit"]);
  const context = useContext(SheetContext);
  const state = context.state;
  const onExit = local.onExit;
  if (state && !state.isModal) return (<>{local.children}</>) as JSX.Element;
  const isDismissable = state?.isDismissable ?? true;
  /** Our class for the look that is asked for now. */
  const ours = () => slotsFor({ variant: local.variant ?? "opaque" }).backdrop();
  const cls = stateClass(local, ours, ["class", "variant"]);
  const shade = firstShade(state);
  return (
    <ModalOverlay
      class={cls}
      data-slot="sheet-backdrop"
      data-sheet-snap-points={state?.snapPoints ? "true" : undefined}
      isDismissable={isDismissable}
      isKeyboardDismissDisabled={!isDismissable}
      style={(local.style ?? shade) as never}
      onExit={(element: HTMLElement) => {
        letBackdropLeave(element);
        return onExit?.(element);
      }}
      {...rest}
    >
      {(layer: ModalRenderProps) => (
        <Provider token={SheetContext} value={context}>
          {childrenOf(local.children, layer)}
        </Provider>
      )}
    </ModalOverlay>
  );
};

/** The box at the edge of the window that slides in and holds the dialog. */
export const SheetContent = (props: SheetContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SheetContext);
  const state = context.state;
  const placement = state?.placement ?? "bottom";
  const cls = stateClass(local, () => slotsFor({ placement, isDetached: state?.isDetached }).content());
  if (state && !state.isModal) {
    return <ModelessSheet cls={cls} placement={placement} context={context} children={local.children} />;
  }
  return (
    <Modal
      class={cls}
      data-placement={placement}
      data-sheet-detached={state?.isDetached ? "true" : undefined}
      data-slot="sheet-content"
      {...rest}
    >
      {(layer: ModalRenderProps) => (
        <Provider token={SheetContext} value={context}>
          {childrenOf(local.children, layer)}
        </Provider>
      )}
    </Modal>
  );
};
