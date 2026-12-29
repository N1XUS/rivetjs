// Ported from HeroUI v3.2.6 packages/react/src/components/modal/modal.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Dialog } from "@rivetjs/cdk/dialog";
import type { DialogRenderProps } from "@rivetjs/cdk/dialog";
import { Modal, ModalOverlay } from "@rivetjs/cdk/modal";
import type { ModalRenderProps } from "@rivetjs/cdk/modal";
import { attachDialogMotion } from "@rivetjs/cdk/modal/motion";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot, renderSlot } from "@rivetjs/runtime/slot";

import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { overlayMotion } from "../../utils/overlay-motion.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { SurfaceContext } from "../surface/index.ts";
import { ModalContext, slotsFor, slotsOf } from "./context.ts";
import type { ModalContextValue } from "./context.ts";
import { ModalCloseTrigger } from "./parts.tsx";
import { BACKDROP_KEYS } from "./props.ts";
import type {
  ModalBackdropProps,
  ModalContainerProps,
  ModalContentProps,
  ModalDialogProps,
} from "./props.ts";
import { stateClass } from "../../utils/state-class.tsx";

const DIALOG_SURFACE = { variant: "default" as SurfaceVariants["variant"] };

/** The layer over the page. A press on it closes the modal. */
export const ModalBackdrop = (props: ModalBackdropProps): JSX.Element => {
  overlayMotion();
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isAnimated",
    "isDismissable",
    "onClick",
    "variant",
  ]);
  const cls = stateClass(local, () => slotsFor({ variant: local.variant }).backdrop(), ["class", "variant"]);
  const onClick = local.onClick as ((event: MouseEvent) => void) | undefined;
  const motion = local.isAnimated === false ? undefined : attachDialogMotion;
  return (
    <ModalOverlay
      class={cls}
      data-slot="modal-backdrop"
      isDismissable={local.isDismissable ?? true}
      onClick={(event: MouseEvent) => {
        event.stopPropagation();
        onClick?.(event);
      }}
      {...rest}
      motion={motion}
    >
      {local.children}
    </ModalOverlay>
  );
};

/** The box that places the dialog in the window and gives it its size. */
export const ModalContainer = (props: ModalContainerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "placement", "scroll", "size"]);
  const placement = local.placement ?? "auto";
  /** Our class for the scroll and size that are asked for now. */
  const ours = () => slotsFor({ scroll: local.scroll, size: local.size }).container();
  const cls = stateClass(local, ours, ["class", "scroll", "size"]);
  const context: ModalContextValue = { inModal: true, placement, scroll: local.scroll, size: local.size };
  return (
    <Modal class={cls} data-placement={placement} data-slot="modal-container" {...rest}>
      {(state: ModalRenderProps) => (
        <Provider token={ModalContext} value={context}>
          {typeof local.children === "function" && !isSlot(local.children)
            ? (local.children as (state: ModalRenderProps) => Content)(state)
            : (local.children as Content)}
        </Provider>
      )}
    </Modal>
  );
};

/** The surface with the content. It keeps the focus inside while it is open. */
export const ModalDialog = (props: ModalDialogProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ModalContext);
  /** Our class and the one of the app in one text. */
  const classOf = () => composeSlotClassName(slotsOf(context)?.dialog, local.class) ?? "";
  const cls = hasLiveProp(local, ["class"]) ? () => classOf() : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <Dialog class={cls as never} data-placement={context.placement} data-slot="modal-dialog" {...rest}>
      {local.children}
    </Dialog>
  );
  return (
    <Provider token={SurfaceContext} value={DIALOG_SURFACE}>
      {content()}
    </Provider>
  );
};

/** Backdrop, container, dialog and close button in one part, for a modal that needs nothing of its own between them. */
export const ModalContent = (props: ModalContentProps): JSX.Element => {
  const [local, others] = splitLive(props, [
    "backdrop",
    "children",
    "closeButton",
    "placement",
    "scroll",
    "size",
  ]);
  const [forBackdrop, rest] = splitLive(others, BACKDROP_KEYS);
  const children = local.children;
  return (
    <ModalBackdrop variant={local.backdrop} {...forBackdrop}>
      <ModalContainer placement={local.placement} scroll={local.scroll} size={local.size}>
        <ModalDialog {...rest}>
          {(state: DialogRenderProps) => (
            <>
              {local.closeButton !== false && <ModalCloseTrigger />}
              {renderSlot(children, state)}
            </>
          )}
        </ModalDialog>
      </ModalContainer>
    </ModalBackdrop>
  );
};
