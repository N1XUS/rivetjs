// Ported from HeroUI v3.2.6 packages/react/src/components/drawer/drawer.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Dialog, OverlayTriggerStateContext } from "@rivetjs/cdk/dialog";
import type { DialogRenderProps } from "@rivetjs/cdk/dialog";
import { Modal, ModalOverlay } from "@rivetjs/cdk/modal";
import type { ModalRenderProps } from "@rivetjs/cdk/modal";
import { closeOverlay } from "@rivetjs/cdk/state/overlays";
import type { OverlayTriggerState } from "@rivetjs/cdk/state/overlays";
import { useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { renderSlot } from "@rivetjs/runtime/slot";

import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { hasLiveProp, renderChildren, splitLive } from "../../utils/live.tsx";
import { overlayMotion } from "../../utils/overlay-motion.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { stateClass } from "../../utils/state-class.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { DrawerContext, slotsFor, slotsOf } from "./context.ts";
import type { DrawerContextValue } from "./context.ts";
import { drawerDrag } from "./drag.ts";
import { DrawerCloseTrigger } from "./parts.tsx";
import { BACKDROP_KEYS } from "./props.ts";
import type {
  DrawerBackdropProps,
  DrawerContainerProps,
  DrawerContentProps,
  DrawerDialogProps,
} from "./props.ts";

const DIALOG_SURFACE = { variant: "default" as SurfaceVariants["variant"] };

/** The layer over the page. A press on it closes the drawer. */
export const DrawerBackdrop = (props: DrawerBackdropProps): JSX.Element => {
  overlayMotion();
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isDismissable", "variant"]);
  const { placement } = useContext(DrawerContext);
  const isDismissable = local.isDismissable ?? true;
  const cls = stateClass(local, () => slotsFor({ variant: local.variant }).backdrop(), ["class", "variant"]);
  const context: DrawerContextValue = { inDrawer: true, isDismissable, placement };
  return (
    <ModalOverlay class={cls} data-slot="drawer-backdrop" isDismissable={isDismissable} {...rest}>
      {(state: ModalRenderProps) => (
        <Provider token={DrawerContext} value={context}>
          {renderChildren(local.children, state)}
        </Provider>
      )}
    </ModalOverlay>
  );
};

/** The box that slides in from one side and holds the dialog. */
export const DrawerContainer = (props: DrawerContainerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "placement"]);
  const outer = useContext(DrawerContext);
  /** The side that is asked for now, from here or from the root. */
  const placementNow = () => local.placement ?? outer.placement ?? "bottom";
  const placement = placementNow();
  /** Our class for the side that is asked for now. */
  const ours = () => slotsFor({ placement: placementNow() }).content();
  const cls = stateClass(local, ours, ["class", "placement"]);
  const context: DrawerContextValue = { inDrawer: true, placement, isDismissable: outer.isDismissable };
  return (
    <Modal class={cls} data-placement={placement} data-slot="drawer-content" {...rest}>
      {(state: ModalRenderProps) => (
        <Provider token={DrawerContext} value={context}>
          {renderChildren(local.children, state)}
        </Provider>
      )}
    </Modal>
  );
};

/** The surface with the content. A finger can push it back out, unless the drawer is not dismissable. */
export const DrawerDialog = (props: DrawerDialogProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DrawerContext);
  const isDismissable = context.isDismissable ?? true;
  const placement = context.placement;
  const overlay = useContext(OverlayTriggerStateContext) as OverlayTriggerState | null | undefined;
  const dialog = createRef<HTMLElement>();
  clientEffect(() => {
    const element = dialog();
    if (!element || !isDismissable) return;
    return drawerDrag(element, { placement, close: () => overlay && closeOverlay(overlay) });
  });
  /** Our class and the one of the app in one text. */
  const classOf = () => composeSlotClassName(slotsOf(context)?.dialog, local.class) ?? "";
  const cls = hasLiveProp(local, ["class"]) ? () => classOf() : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <Dialog
      ref={dialog}
      class={cls as never}
      data-placement={placement}
      data-slot="drawer-dialog"
      style={isDismissable ? { touchAction: "none" } : undefined}
      {...rest}
    >
      {local.children}
    </Dialog>
  );
  return (
    <Provider token={SurfaceContext} value={DIALOG_SURFACE}>
      {content()}
    </Provider>
  );
};

/** Backdrop, container, dialog and close button in one part, for a drawer that needs nothing of its own between them. */
export const DrawerContent = (props: DrawerContentProps): JSX.Element => {
  const [local, others] = splitLive(props, ["backdrop", "children", "closeButton", "placement"]);
  const [forBackdrop, rest] = splitLive(others, BACKDROP_KEYS);
  const children = local.children;
  return (
    <DrawerBackdrop variant={local.backdrop} {...forBackdrop}>
      <DrawerContainer placement={local.placement}>
        <DrawerDialog {...rest}>
          {(state: DialogRenderProps) => (
            <>
              {local.closeButton !== false && <DrawerCloseTrigger />}
              {renderSlot(children, state)}
            </>
          )}
        </DrawerDialog>
      </DrawerContainer>
    </DrawerBackdrop>
  );
};
