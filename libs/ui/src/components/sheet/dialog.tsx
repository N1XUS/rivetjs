import { Dialog, OverlayTriggerStateContext } from "@rivetjs/cdk/dialog";
import { snapPointTransform } from "@rivetjs/cdk/sheet-motion";
import type { OverlayTriggerState } from "@rivetjs/cdk/state/overlays";
import { untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { SheetContext, slotsOf } from "./context.ts";
import { attachDrag, followSnap } from "./drag.ts";
import type { DragHolder } from "./drag.ts";
import { showOpenState } from "./open-state.ts";
import type { SheetDialogProps } from "./props.ts";
import { firstSnapIndex, sheetSnapIndex } from "./sheet-state.ts";
import type { SheetState } from "./sheet-state.ts";

const DIALOG_SURFACE = { variant: "default" as SurfaceVariants["variant"] };

/** Puts the sheet at its snap point in the first picture, also on the server, where nothing can be measured. */
const firstPlace = (state: SheetState | undefined): Record<string, string | undefined> | undefined => {
  if (!state?.snapPoints) return undefined;
  return { transform: snapPointTransform(state.placement, state.snapPoints[firstSnapIndex(state)]) };
};

/** The surface with the content, which a finger can move to a snap point or out of the window. */
export const SheetDialog = (props: SheetDialogProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "style"]);
  const context = useContext(SheetContext);
  const state = context.state;
  const overlay = useContext(OverlayTriggerStateContext) as OverlayTriggerState | null | undefined;
  const dialog = createRef<HTMLElement>();
  const holder: DragHolder = {};
  clientEffect(() => {
    const element = dialog();
    if (!element || !state) return;
    return untrack(() => attachDrag(element, state, overlay, holder));
  });
  clientEffect(() => {
    if (!state?.snapPoints) return;
    const index = sheetSnapIndex(state);
    untrack(() => followSnap(holder, index));
  });
  clientEffect(() => {
    const element = dialog();
    if (!element || !state) return;
    const isOpen = !!overlay?.isOpen();
    return untrack(() => showOpenState(element, state, isOpen));
  });
  const place = firstPlace(state);
  /** Our class and the one of the app in one text. */
  const classOf = () => composeSlotClassName(slotsOf(context)?.dialog, local.class) ?? "";
  const cls = hasLiveProp(local, ["class"]) ? () => classOf() : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <Dialog
      ref={dialog}
      class={cls as never}
      data-placement={state?.placement ?? "bottom"}
      data-sheet-detached={state?.isDetached ? "true" : undefined}
      data-sheet-drawer=""
      data-sheet-id={state?.sheetId}
      data-sheet-snap-points={state?.snapPoints ? "true" : undefined}
      data-slot="sheet-dialog"
      style={(local.style ?? place) as never}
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
