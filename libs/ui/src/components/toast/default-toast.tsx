// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { QueuedToast, ToastState } from "@rivetjs/cdk/state/toast";
import { UNSTABLE_ToastStateContext as ToastStateContext } from "@rivetjs/cdk/toast";
import { computed, useContext } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { Spinner } from "../spinner/index.ts";
import { ToastContext } from "./context.ts";
import type { ToastPlacement } from "./context.ts";
import { ToastIndicator } from "./indicator.tsx";
import { ToastActionButton, ToastCloseButton, ToastContent, ToastDescription, ToastTitle } from "./parts.tsx";
import { Toast } from "./toast.tsx";
import type { ToastContentValue } from "./types.ts";

/** What the provider tells a toast without a layout of the app. */
interface DefaultToastProps {
  /** The toast to draw, with its content. */
  toast: QueuedToast<ToastContentValue>;
  /** Where on the screen the toasts stand. */
  placement: ToastPlacement;
  /** How much smaller each toast behind the front one is. */
  scaleFactor: number;
}

/** Our arrangement of the parts, drawn from the content in the queue. */
export const DefaultToast = (props: DefaultToastProps): JSX.Element => {
  const toast = props.toast;
  const state = useContext(ToastStateContext) as ToastState<ToastContentValue>;
  const context = useContext(ToastContext);
  /** The present content. An update changes it in place and tells the queue, so the queue is what has to be read. */
  const content = (): ToastContentValue => {
    state.visibleToasts();
    return (toast.content as ToastContentValue | undefined) ?? {};
  };
  const variant = computed(() => content().variant);
  const indicator = computed(() => content().indicator);
  const isLoading = computed(() => content().isLoading ?? false);
  const title = computed(() => content().title);
  const description = computed(() => content().description);
  const actionProps = computed(() => content().actionProps);
  /** On a phone the button stands below the words, elsewhere next to them. */
  const isMobile = () => context.isMobile?.() ?? false;
  /** Whether the content brings a button with something in it. */
  const hasAction = () => !!actionProps()?.children;
  /** The button of the app, made anew when an update brings other props. */
  const action = () => {
    const given = actionProps();
    return given?.children ? <ToastActionButton {...given}>{given.children}</ToastActionButton> : null;
  };

  return (
    <Toast placement={props.placement} scaleFactor={props.scaleFactor} toast={toast} variant={variant()}>
      <Show when={() => indicator() !== null}>
        {() => (
          <ToastIndicator variant={variant()}>
            {() => (isLoading() ? <Spinner color="current" size="sm" /> : (indicator() as Content))}
          </ToastIndicator>
        )}
      </Show>
      <ToastContent>
        <Show when={() => !!title()}>{() => <ToastTitle>{() => title() as Content}</ToastTitle>}</Show>
        <Show when={() => !!description()}>
          {() => <ToastDescription>{() => description() as Content}</ToastDescription>}
        </Show>
        <Show when={() => isMobile() && hasAction()}>{() => action()}</Show>
      </ToastContent>
      <Show when={() => !isMobile() && hasAction()}>{() => action()}</Show>
      <ToastCloseButton />
    </Toast>
  );
};
