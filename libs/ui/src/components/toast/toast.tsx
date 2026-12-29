// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ToastState } from "@rivetjs/cdk/state/toast";
import {
  UNSTABLE_Toast as ToastPrimitive,
  UNSTABLE_ToastStateContext as ToastStateContext,
} from "@rivetjs/cdk/toast";
import type { ToastProps as ToastPrimitiveProps, ToastRenderProps } from "@rivetjs/cdk/toast";
import { effect, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { ref as createRef } from "@rivetjs/runtime/dom";
import type { Ref } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ToastVariants } from "../../../styles/src/components/toast/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderClass, splitLive } from "../../utils/live.tsx";
import { DEFAULT_SCALE_FACTOR } from "./constants.ts";
import { slotsOf, ToastContext } from "./context.ts";
import { createMeasuredHeight } from "./measured-height.ts";
import { applyReach } from "./reach.ts";
import { setRef } from "./set-ref.ts";
import { createStackPlace } from "./stack-place.ts";
import type { CSSVariables } from "./stack-place.ts";
import type { ToastContentValue } from "./types.ts";

// @rivet-class-resolvers slotsOf

/** What an app passes to `Toast`, the element of one message. */
export interface ToastProps<T extends object = ToastContentValue>
  extends ToastPrimitiveProps<T>, ToastVariants {
  /**
   * How much smaller each toast behind the front one is. Taken from the provider when left out.
   * @default 0.05
   */
  scaleFactor?: number;
  /** Gets the element of the toast: a `ref()` or a function. */
  ref?: Ref<HTMLDivElement> | ((el: HTMLDivElement) => void);
}

/** A `class` that depends on the state of the toast. */
type ToastClass<T extends object> = string | ((values: ToastRenderProps<T>) => string);

/** One message in the stack, which knows its place there and measures itself. */
export const Toast = <T extends object = ToastContentValue>(props: ToastProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "placement",
    "ref",
    "render",
    "scaleFactor",
    "style",
    "toast",
    "variant",
  ]);
  const context = useContext(ToastContext);
  const state = useContext(ToastStateContext) as ToastState<T>;
  const { toast, style: ofApp, ref: refOfApp, render: renderOfApp } = local;
  const key = toast?.key;
  const placement = local.placement ?? context.placement;
  const scaleFactor = local.scaleFactor ?? context.scaleFactor ?? DEFAULT_SCALE_FACTOR;

  const element = createRef<HTMLDivElement>();
  const height = createMeasuredHeight(element);
  const place = createStackPlace({ toast, state, context, scaleFactor, height });
  const isEntering = createEntering();

  effect(() => {
    const measured = height();
    if (key && typeof measured === "number") untrack(() => context.onToastHeightChange?.(key, measured));
  });
  if (key) onCleanup(() => context.onToastHeightRemove?.(key));

  effect(() => {
    const el = element();
    if (!el) return;
    const reach = {
      isFrontmost: place.isFrontmost(),
      isExpanded: place.isExpanded(),
      isHidden: place.isHidden(),
      isExiting: place.isExiting(),
    };
    untrack(() => {
      applyReach(el, reach);
      if (reach.isExiting && key) context.exitWithElement?.(key, el);
    });
  });

  /** The place in the stack, with the style of the app over it. */
  const style = (values: ToastRenderProps<T>): CSSVariables => ({
    ...place.style(),
    ...((typeof ofApp === "function" ? ofApp(values as never) : ofApp) as CSSVariables | undefined),
  });
  /** Our class and the one of the app, which may depend on the state of the toast. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      slotsOf(context)?.toast({ variant: local.variant }),
    ) as ToastClass<T>;

  return (
    <ToastPrimitive
      {...(rest as object)}
      class={((values: ToastRenderProps<T>) => renderClass(classOf(), values)) as never}
      style={style as never}
      toast={toast}
      render={(attrs, renderProps) => {
        const attributes: Record<string, unknown> = {
          ...(attrs as object),
          ref: (el: HTMLDivElement) => {
            setRef(element, el);
            setRef(refOfApp, el);
          },
          "data-entering": () => (isEntering() ? "true" : undefined),
          "data-exiting": () => (place.isExiting() ? "true" : undefined),
          "data-expanded": () => (place.isExpanded() ? "true" : undefined),
          "data-frontmost": () => (place.isFrontmost() ? "true" : undefined),
          "data-hidden": () => (place.isHidden() ? "true" : undefined),
          "data-index": () => place.index(),
          "data-placement": placement,
          "data-slot": "toast",
        };
        return renderOfApp ? (
          (renderOfApp as (attributes: object, state: unknown) => JSX.Element)(attributes, renderProps)
        ) : (
          <div {...(attributes as {})} />
        );
      }}
    >
      {local.children}
    </ToastPrimitive>
  );
};

/** True for the first two frames, so that the element is painted once where its entrance starts. */
function createEntering(): () => boolean {
  const isEntering = signal(true);
  if (typeof requestAnimationFrame !== "function") return isEntering;
  let second = 0;
  const first = requestAnimationFrame(() => {
    second = requestAnimationFrame(() => isEntering.set(false));
  });
  onCleanup(() => {
    cancelAnimationFrame(first);
    cancelAnimationFrame(second);
  });
  return isEntering;
}
