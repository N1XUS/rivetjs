import { Button } from "@rivetjs/cdk/button";
import { DialogTrigger } from "@rivetjs/cdk/dialog";
import { createId } from "@rivetjs/cdk/id";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import { stateClass } from "../../utils/state-class.tsx";
import { SheetContext, slotsOf } from "./context.ts";
import type { SheetContextValue } from "./context.ts";
import type { SheetRootProps, SheetTriggerProps } from "./props.ts";
import { createSheetState, OPTION_KEYS } from "./sheet-state.ts";

/** Holds what opens the sheet and the sheet itself, and knows whether it is open and at which snap point. */
export const SheetRoot = (props: SheetRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "state",
    "isNested",
    "onClose",
    "onOpenChange",
    ...OPTION_KEYS,
  ]);
  const parent = useContext(SheetContext);
  const parentId = local.isNested ? parent.state?.sheetId : undefined;
  const context: SheetContextValue = { state: createSheetState(local, createId(), parentId) };
  const overlay = local.state;
  const ofApp = local.onOpenChange;
  const onClose = local.onClose;
  const controlled = overlay ? { isOpen: overlay.isOpen } : {};
  /** Tells everybody who wants to know, the state of the app first. */
  const onOpenChange = (isOpen: boolean) => {
    overlay?.setOpen(isOpen);
    ofApp?.(isOpen);
    if (!isOpen) onClose?.();
  };
  const children = local.children;
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <DialogTrigger data-slot="sheet-root" {...rest} {...controlled} onOpenChange={onOpenChange}>
      {children}
    </DialogTrigger>
  );
  return (
    <Provider token={SheetContext} value={context}>
      {content()}
    </Provider>
  );
};

/** A sheet that is opened from inside another one, which steps back meanwhile. */
export const SheetNestedRoot = (props: Omit<SheetRootProps, "isNested">): JSX.Element => (
  <SheetRoot {...props} isNested />
);

/** Opens the sheet when it is pressed. A plain button without a look of ours. */
export const SheetTrigger = (props: SheetTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SheetContext);
  const cls = stateClass(local, () => slotsOf(context)?.trigger());
  return (
    <Button class={cls} data-slot="sheet-trigger" {...rest}>
      {local.children}
    </Button>
  );
};
