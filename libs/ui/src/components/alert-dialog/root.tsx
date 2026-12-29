// Ported from HeroUI v3.2.6 packages/react/src/components/alert-dialog/alert-dialog.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { DialogTrigger as AlertDialogTriggerPrimitive } from "@rivetjs/cdk/dialog";
import type { DialogTriggerProps } from "@rivetjs/cdk/dialog";
import { Pressable as PressablePrimitive } from "@rivetjs/cdk/interactions/pressable";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { AlertDialogContext, slotsOf } from "./context.ts";

const ROOT_CONTEXT: AlertDialogContext = { inAlertDialog: true };

/** Props of the root, which holds what opens the dialog and the dialog itself. */
export type AlertDialogRootProps = DialogTriggerProps;

/** Holds what opens the dialog and the dialog itself, and knows whether it is open. */
export const AlertDialogRoot = (props: AlertDialogRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children"]);
  /** Trigger and dialog, made inside of the provider so that they find the context. */
  const content = () => (
    <AlertDialogTriggerPrimitive data-slot="alert-dialog-root" {...rest}>
      {local.children}
    </AlertDialogTriggerPrimitive>
  );

  return (
    <Provider token={AlertDialogContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of the element that opens the dialog. */
export type AlertDialogTriggerProps = JSX.IntrinsicElements["div"];

/** Makes anything open the dialog, such as a card. A `Button` does it without this part. */
export const AlertDialogTrigger = (props: AlertDialogTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AlertDialogContext);

  return (
    <PressablePrimitive>
      {(pressProps: Record<string, unknown>) => (
        <div
          class={composeSlotClassName(slotsOf(context)?.trigger, local.class as string | undefined)}
          data-slot="alert-dialog-trigger"
          role="button"
          {...(pressProps as JSX.IntrinsicElements["div"])}
          {...rest}
          ref={pressProps.ref as never}
        >
          {local.children}
        </div>
      )}
    </PressablePrimitive>
  );
};
