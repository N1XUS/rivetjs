// Ported from HeroUI v3.2.6 packages/react/src/components/drawer/drawer.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/cdk/button";
import { DialogTrigger } from "@rivetjs/cdk/dialog";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import { stateClass } from "../../utils/state-class.tsx";
import { DrawerContext, slotsOf } from "./context.ts";
import type { DrawerContextValue } from "./context.ts";
import type { DrawerRootProps, DrawerTriggerProps } from "./props.ts";

const ROOT_CONTEXT: DrawerContextValue = { inDrawer: true, placement: undefined, isDismissable: true };

/** Holds what opens the drawer and the drawer itself, and knows whether it is open. */
export const DrawerRoot = (props: DrawerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "placement", "state"]);
  const context: DrawerContextValue =
    local.placement === undefined ? ROOT_CONTEXT : { ...ROOT_CONTEXT, placement: local.placement };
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
    <DialogTrigger data-slot="drawer-root" {...rest} {...controlled}>
      {children}
    </DialogTrigger>
  );
  return (
    <Provider token={DrawerContext} value={context}>
      {content()}
    </Provider>
  );
};

/** Opens the drawer when it is pressed. A plain button without a look of ours. */
export const DrawerTrigger = (props: DrawerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DrawerContext);
  const cls = stateClass(local, () => slotsOf(context)?.trigger());
  return (
    <Button class={cls} data-slot="drawer-trigger" {...rest}>
      {local.children}
    </Button>
  );
};
