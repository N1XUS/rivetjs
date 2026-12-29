// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ToastState } from "@rivetjs/cdk/state/toast";
import { UNSTABLE_ToastStateContext as ToastStateContext } from "@rivetjs/cdk/toast";
import type { ToastRegionRenderProps } from "@rivetjs/cdk/toast";
import { computed, effect, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Ref } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderClass } from "../../utils/live.tsx";
import { slotsFor, ToastContext } from "./context.ts";
import type { ToastContextValue } from "./context.ts";
import { exitAwareQueueOf } from "./exit-aware-queue.ts";
import { focusOnHotkey } from "./hotkey.ts";
import type { RegionOptions } from "./provider-props.ts";
import {
  createToastHeights,
  finishExitWithElement,
  pauseWhileInUse,
  pauseWhilePageIsHidden,
  watchExits,
  watchMobile,
} from "./region-state.ts";
import { setRef } from "./set-ref.ts";
import type { CSSVariables } from "./stack-place.ts";
import { watchStackUse } from "./stack-use.ts";

// @rivet-class-resolvers slotsFor

/** What the region gets from the cdk part that makes it, and from the provider. */
interface ToastRegionHostProps<T extends object> {
  /** Attributes for the element, with its `ref` and the toasts as `children`. */
  attrs: Record<string, unknown>;
  /** State of the region, for a `class` or `style` that is a function. */
  renderProps: ToastRegionRenderProps<T>;
  /** The props of the provider with all defaults filled in. */
  options: RegionOptions;
}

/** The element around the toasts, and what they have in common. Made with the first toast, gone after the last one. */
export const ToastRegionHost = <T extends object>(props: ToastRegionHostProps<T>): JSX.Element => {
  const { attrs, renderProps, options } = props;
  const { children, class: _class, style: _style, ...rest } = attrs;
  const state = useContext(ToastStateContext) as ToastState<T>;
  const queue = exitAwareQueueOf<object>(untrack(state.visibleToasts));
  const exitingKeys = watchExits(queue);
  const isMobile = watchMobile();
  const isInUse = signal(false);

  effect(() => {
    const region = (attrs.ref as Ref<HTMLElement> | undefined)?.();
    if (!region) return;
    untrack(() => setRef(options.ref, region));
    const listeners = new AbortController();
    watchStackUse(region, isInUse, listeners.signal);
    focusOnHotkey(region, options.hotkey, listeners.signal);
    onCleanup(() => listeners.abort());
  });
  pauseWhileInUse(queue, isInUse);
  pauseWhilePageIsHidden(queue);

  // A single toast has nothing to open up, and one on its way out does not count.
  const isExpanded = computed(() => {
    const count = state.visibleToasts().length - exitingKeys().size;
    return (options.isExpanded || isInUse()) && count > 1;
  });
  const context: ToastContextValue = {
    isInRegion: true,
    placement: options.placement,
    gap: options.gap,
    scaleFactor: options.scaleFactor,
    maxVisibleToasts: options.maxVisibleToasts,
    exitingKeys,
    exitWithElement: queue ? (key, element) => finishExitWithElement(queue, key, element) : undefined,
    isExpanded,
    isMobile,
    ...createToastHeights(),
  };

  /** Our class and the one of the app, which may depend on the state of the region. */
  const regionClass = (): string =>
    renderClass(
      composeTwRenderProps(options.class as never, slotsFor(options.placement).region()),
      renderProps,
    );
  /** The CSS variables that `toast.css` reads, with the style of the app over them. */
  const regionStyle = (): CSSVariables => ({
    "--gap": `${options.gap}px`,
    "--placement": options.placement,
    "--scale-factor": options.scaleFactor,
    "--toast-width": typeof options.width === "number" ? `${options.width}px` : options.width,
    ...(typeof options.style === "function" ? options.style(renderProps as never) : options.style),
  });
  return (
    <div
      {...(rest as {})}
      class={regionClass()}
      style={regionStyle()}
      data-expanded={isExpanded() ? "true" : undefined}
      data-slot="toast-region"
    >
      <Provider token={ToastContext} value={context}>
        {(children as () => Content)()}
      </Provider>
    </div>
  );
};
