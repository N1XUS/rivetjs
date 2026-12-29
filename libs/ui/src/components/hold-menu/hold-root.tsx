import type { HoldController, HoldMenuOptions } from "@rivetjs/cdk/hold-menu";
import { createId } from "@rivetjs/cdk/id";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { HoldContext } from "./context.ts";
import type { HoldContextValue, HoldState } from "./context.ts";

/** What an app passes to `HoldMenu` and `HoldFan`. */
export interface HoldRootProps {
  /** The trigger and the menu, with anything of yours around them. */
  children?: Content;
  /** Keeps people from opening it, by finger, mouse and key. */
  isDisabled?: boolean;
  /** No vibration when it opens and when the finger reaches an action. */
  isSilent?: boolean;
  /** Called when it opens, and when it begins to close. */
  onOpenChange?: (isOpen: boolean) => void;
}

/** What `HoldMenu` and `HoldFan` add to the props of an app. */
interface HoldProps extends HoldRootProps {
  /** The behaviour from the cdk: that of a menu, or that of a fan. */
  attach: (trigger: HTMLElement, options: HoldMenuOptions) => HoldController;
}

/** Holds what is open, and connects trigger, layer and actions to the behaviour. */
export const Hold = (props: HoldProps): JSX.Element => {
  const trigger = signal<HTMLElement | null>(null);
  const isOpen = signal(false);
  const isRendered = signal(false);
  /** Connects the behaviour to the props and signals here. Getters keep a live prop live. */
  const createOptions = (): HoldMenuOptions => {
    const options: HoldMenuOptions = {
      get isDisabled() {
        return untrack(() => props.isDisabled);
      },
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      onRender: (isNeeded) => isRendered.set(isNeeded),
      onOpenChange(next) {
        isOpen.set(next);
        props.onOpenChange?.(next);
      },
    };
    return options;
  };

  let controller: HoldController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const hold = (): HoldController | undefined =>
    untrack(() => {
      const element = trigger();
      return element ? (controller ??= props.attach(element, createOptions())) : undefined;
    });
  clientEffect(() => void hold(), { when: "interaction" });
  onCleanup(() => controller?.destroy());

  const state: HoldState = {
    isOpen,
    open: () => hold()?.open(undefined, focusedElement(untrack(trigger))),
    close: () => hold()?.close(),
  };
  const context: HoldContextValue = {
    id: createId(),
    trigger,
    hold,
    state,
    isDisabled: () => props.isDisabled,
    isRendered,
  };
  return (
    <Provider token={HoldContext} value={context}>
      {props.children}
    </Provider>
  );
};

/** What has the focus on the page of the trigger, `undefined` when nothing has it. */
const focusedElement = (trigger: HTMLElement | null): HTMLElement | undefined => {
  const page = trigger?.ownerDocument;
  const active = page?.activeElement;
  return active instanceof HTMLElement && active !== page?.body ? active : undefined;
};
