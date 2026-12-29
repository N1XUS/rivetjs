// Ported from HeroUI v3.2.6 packages/react/src/components/modal/modal.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { DialogTrigger } from "@rivetjs/cdk/dialog";
import { Pressable } from "@rivetjs/cdk/interactions/pressable";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ModalContext, slotsOf } from "./context.ts";
import type { ModalContextValue } from "./context.ts";
import type { ModalRootProps, ModalTriggerDivProps, ModalTriggerProps } from "./props.ts";

const ROOT_CONTEXT: ModalContextValue = { inModal: true };

/** Holds what opens the modal and the modal itself, and knows whether it is open. */
export const ModalRoot = (props: ModalRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "state"]);
  const state = local.state;
  const controlled = state
    ? {
        isOpen: state.isOpen,
        /** Writes every change back into the state of the app. */
        onOpenChange: (isOpen: boolean) => state.setOpen(isOpen),
      }
    : {};
  const children = local.children;
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <DialogTrigger data-slot="modal-root" {...rest} {...controlled}>
      {children}
    </DialogTrigger>
  );
  return (
    <Provider token={ModalContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Opens the modal when it is pressed. For anything that is not a button of its own, such as a card. */
export const ModalTrigger = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ModalTriggerProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ModalTriggerDivProps, ["children", "class"]);
  const context = useContext(ModalContext);
  return (
    <Pressable>
      {(pressProps: Record<string, unknown>) => (
        <dom.div
          class={composeSlotClassName(slotsOf(context)?.trigger, local.class)}
          data-slot="modal-trigger"
          role="button"
          {...pressProps}
          {...rest}
          ref={pressProps.ref as never}
        >
          {local.children}
        </dom.div>
      )}
    </Pressable>
  );
};
