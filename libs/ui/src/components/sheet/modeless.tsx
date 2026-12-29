import { createEnterAnimation, createExitAnimation } from "@rivetjs/cdk/animation";
import { OverlayTriggerStateContext } from "@rivetjs/cdk/dialog";
import type { ModalRenderProps } from "@rivetjs/cdk/modal";
import { overlay as listenForEscape } from "@rivetjs/cdk/overlay";
import { Overlay } from "@rivetjs/cdk/portal";
import { closeOverlay } from "@rivetjs/cdk/state/overlays";
import type { OverlayTriggerState } from "@rivetjs/cdk/state/overlays";
import { untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Ref } from "@rivetjs/runtime/dom";

import { childrenOf } from "./children-of.ts";
import { SheetContext } from "./context.ts";
import type { SheetContextValue } from "./context.ts";
import type { SheetPlacement } from "./sheet-state.ts";

/** What `Sheet.Content` hands on when the page stays usable. */
interface ModelessSheetProps {
  /** The class of the box, or a function of its state while it can change. */
  cls: string | ((layer: ModalRenderProps) => string);
  /** The edge the sheet slides in from. */
  placement: SheetPlacement;
  /** What the root shares, to share it again in the portal. */
  context: SheetContextValue;
  /** The dialog, or a function that gets the state of the box. */
  children?: unknown;
}

/** The box of a sheet with `isModal={false}`: there while it is open or leaves. Focus and scrolling stay free. */
export function ModelessSheet(props: ModelessSheetProps) {
  const overlay = useContext(OverlayTriggerStateContext) as OverlayTriggerState | null | undefined;
  const box = createRef<HTMLDivElement>();
  /** Whether the sheet is asked to be there. */
  const isOpen = () => !!overlay?.isOpen();
  const isExiting = createExitAnimation(box, isOpen);
  return (
    <span data-rv-overlay-anchor="" style={{ display: "contents" }}>
      <Show when={() => isOpen() || isExiting()}>
        {() => <ModelessBox {...props} box={box} isExiting={isExiting} overlay={overlay} />}
      </Show>
    </span>
  );
}

/** What the box gets from the component that decides whether it is there. */
interface ModelessBoxProps extends ModelessSheetProps {
  /** Holds the element, whose animations are waited for. */
  box: Ref<HTMLDivElement>;
  /** Whether the sheet is closed and still on its way out. */
  isExiting: () => boolean;
  /** Whether the sheet is open, and how to close it. */
  overlay: OverlayTriggerState | null | undefined;
}

/** The element of the box, in a portal. Escape closes it, a press on the page does not. */
function ModelessBox(props: ModelessBoxProps) {
  const { box, isExiting, overlay, context } = props;
  const isEntering = createEnterAnimation(box);
  const isDismissable = context.state?.isDismissable ?? true;
  clientEffect(() => {
    const element = box();
    if (!element || !overlay?.isOpen()) return;
    /** Closes the sheet the way a press on its button does. */
    const onClose = () => closeOverlay(overlay);
    return untrack(() =>
      listenForEscape(element, { isOpen: true, onClose, isKeyboardDismissDisabled: !isDismissable }),
    );
  });
  const layer: ModalRenderProps = { isEntering, isExiting, state: overlay as OverlayTriggerState };
  const cls = props.cls;
  const children = props.children;
  return (
    <Overlay isExiting={isExiting}>
      <div
        ref={box}
        class={(typeof cls === "function" ? () => cls(layer) : cls) as never}
        data-entering={() => (isEntering() ? "true" : undefined)}
        data-exiting={() => (isExiting() ? "true" : undefined)}
        data-placement={props.placement}
        data-sheet-detached={context.state?.isDetached ? "true" : undefined}
        data-sheet-modal="false"
        data-slot="sheet-content"
      >
        <Provider token={SheetContext} value={context}>
          {childrenOf(children, layer)}
        </Provider>
      </div>
    </Overlay>
  );
}
