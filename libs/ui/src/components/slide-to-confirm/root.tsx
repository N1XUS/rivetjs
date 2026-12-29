import type { SlideToConfirmState } from "@rivetjs/cdk/slide-to-confirm";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { slideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
import type { SlideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { SlideToConfirmContent } from "./content.tsx";
import { SlideToConfirmContext } from "./context.ts";
import { createSlideFlow } from "./flow.ts";
import type { FlowProps } from "./flow.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import { SlideToConfirmResult } from "./result.tsx";

const SLOTS = slideToConfirmVariants();

/** What an app passes to `SlideToConfirm`: the words, what happens at the end, and the pictures. */
export interface SlideToConfirmRootProps extends Omit<PartProps<"div">, "color" | "onProgress">, FlowProps {
  /** What to do, in the bar: "Slide to pay $48". Also the name of the slider. */
  label: string;
  /** The parts in your own layout. @default `SlideToConfirm.Content` and `SlideToConfirm.Result` */
  children?: Content;
  /** In the thumb. `null`: none. @default an arrow */
  icon?: Content | null;
  /** Behind the label, where the thumb goes. `null`: none. @default three small arrows */
  hintIcon?: Content | null;
  /** While it waits. `null`: none. @default a spinner */
  waitingIcon?: Content | null;
  /** Before the answer. `null`: none. @default a check that draws itself */
  doneIcon?: Content | null;
  /** Color of the bar and of the way that is done. @default "accent" */
  color?: SlideToConfirmVariants["color"];
}

/** A slider that confirms at its end, for what must not happen by accident. Nothing runs before the first press or key. */
export const SlideToConfirmRoot = (props: SlideToConfirmRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "color",
    "doneIcon",
    "hintIcon",
    "icon",
    "isDisabled",
    "isSilent",
    "label",
    "labels",
    "onConfirm",
    "onFocusOut",
    "onKeyDown",
    "onPointerDown",
    "onProgress",
    "onStateChange",
    "ref",
    "resetAfter",
    "state",
    "waitingIcon",
  ]);
  const root = createRef<HTMLDivElement>();
  const flow = createSlideFlow(local, root);
  const { attach, first, follow, slide } = flow;
  if (!flow.isControlled) clientEffect(() => void attach(), { when: "interaction" });
  else if (first === "idle") clientEffect(follow, { when: "interaction" });
  else clientEffect(follow, { when: "load" });
  onCleanup(flow.destroy);

  /** What a screen reader hears when the state changes. */
  const said = (): string => {
    const state: SlideToConfirmState = slide.state();
    if (state === "idle") return slide.error();
    return local.labels?.[state] ?? DEFAULT_LABELS[state];
  };
  /** Draws your parts or ours. Called inside the provider, where the parts can read the context. */
  const content = (): Content =>
    local.children ?? (
      <>
        <SlideToConfirmContent />
        <SlideToConfirmResult />
      </>
    );
  return (
    <div
      data-slot="slide-to-confirm"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={slideToConfirmVariants({ color: local.color }).base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-state={first === "idle" ? undefined : first}
      data-slide-to-confirm=""
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event) && isOnThumb(event)) attach()?.key(event);
      }}
      onFocusOut={(event) => {
        local.onFocusOut?.(event);
        attach()?.blur();
      }}
    >
      <div aria-hidden="true" class={SLOTS.half()} data-slide-half="left">
        <div class={SLOTS.bar()} />
      </div>
      <div aria-hidden="true" class={SLOTS.half()} data-slide-half="right">
        <div class={SLOTS.bar()} />
      </div>
      <Provider
        token={SlideToConfirmContext}
        value={{
          slide,
          label: () => local.label,
          text: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
          isDisabled: () => local.isDisabled,
          icon: () => local.icon,
          hintIcon: () => local.hintIcon,
          waitingIcon: () => local.waitingIcon,
          doneIcon: () => local.doneIcon,
        }}
      >
        {content()}
      </Provider>
      <span class={SLOTS.status()} role="status" data-slot="slide-to-confirm-status">
        {said()}
      </span>
    </div>
  );
};

/** Tells whether a key is for the thumb. Keys in a field or on a button of the app are theirs. */
const isOnThumb = ({ target }: Event): boolean =>
  target instanceof Element && !!target.closest("[data-slide-thumb]");
