// SlideToConfirm: a slider that confirms at its end. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachSlideToConfirm` of `@rivetjs/cdk/slide-to-confirm`; this file is markup, labels and what is announced.
// - The server renders the bar at rest. Nothing runs before the first press or key.
import { attachSlideToConfirm } from "@rivetjs/cdk/slide-to-confirm";
import type { SlideToConfirmController, SlideToConfirmState } from "@rivetjs/cdk/slide-to-confirm";
import { batch, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Icon } from "@rivetjs/kit/icon";
import { ArrowRight, Check, ChevronRight } from "lucide";

import { slideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
import type { SlideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = slideToConfirmVariants();

interface SlideToConfirmRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onProgress"> {
  /** What to do, in the bar: "Slide to pay $48". Also the name of the slider. */
  label: string;
  /** What letting go at the end does: "Pay $48". It appears behind the thumb. */
  actionLabel: string;
  /**
   * The answer when it worked.
   *
   * @default "Done"
   */
  doneLabel?: string;
  /**
   * Takes the place of `label` when `onConfirm` failed. A function gets the error.
   *
   * @default "Failed. Slide to retry"
   */
  errorLabel?: string | ((error: unknown) => string);
  /**
   * Said to a screen reader while the promise is open.
   *
   * @default "Please wait"
   */
  waitingLabel?: string;
  /** Runs at the end of the way. The bar waits for the promise. */
  onConfirm?: () => unknown;
  /** `"idle"`, `"waiting"`, `"done"`. After a failure `"idle"` again, with the error. */
  onStateChange?: (state: SlideToConfirmState, error?: unknown) => void;
  /** Called with `0` to `1` while the thumb moves. The same number is in `--slide-progress` then. Read once. */
  onProgress?: (progress: number) => void;
  /** Ready for the next time this many milliseconds after it is done. Without it the bar stays done. */
  resetAfter?: number;
  /** In the thumb. @default an arrow */
  icon?: Content;
  /** @default "default" */
  color?: SlideToConfirmVariants["color"];
  isDisabled?: boolean;
  /** No vibration at the end of the way and with the answer. */
  isSilent?: boolean;
  class?: string;
}

/** Keys a page that is still starting must not act on itself. */
const KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown Home End Enter Space";

const SlideToConfirmRoot = (props: SlideToConfirmRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "actionLabel",
    "class",
    "color",
    "doneLabel",
    "errorLabel",
    "icon",
    "isDisabled",
    "isSilent",
    "label",
    "onConfirm",
    "onProgress",
    "onStateChange",
    "resetAfter",
    "waitingLabel",
  ]);
  const root = createRef<HTMLDivElement>();
  const state = signal<SlideToConfirmState>("idle");
  const failure = signal("");
  const errorText = (error: unknown): string => {
    const label = local.errorLabel ?? "Failed. Slide to retry";
    return typeof label === "function" ? label(error) : label;
  };
  let slide: SlideToConfirmController | undefined;
  const attach = (): SlideToConfirmController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (slide ??= attachSlideToConfirm(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get resetAfter() {
          return untrack(() => local.resetAfter);
        },
        onConfirm: () => local.onConfirm?.(),
        onStateChange: (next, error) => {
          batch(() => {
            state.set(next);
            failure.set(next === "idle" && element.hasAttribute("data-failed") ? errorText(error) : "");
          });
          local.onStateChange?.(next, error);
        },
        onProgress: local.onProgress ? (progress) => local.onProgress?.(progress) : undefined,
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => slide?.destroy());
  const said = (): string => (state() === "waiting" ? (local.waitingLabel ?? "Please wait") : state() === "done" ? (local.doneLabel ?? "Done") : failure());
  return (
    <div
      {...rest}
      ref={root}
      class={slideToConfirmVariants({ color: local.color }).base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-slide-to-confirm=""
      data-slot="slide-to-confirm"
      onPointerDown={(event) => attach()?.press(event)}
      onKeyDown={(event) => attach()?.key(event)}
      onFocusOut={() => attach()?.blur()}
    >
      <div aria-hidden="true" class={SLOTS.half()} data-slide-half="left">
        <div class={SLOTS.bar()} />
      </div>
      <div aria-hidden="true" class={SLOTS.half()} data-slide-half="right">
        <div class={SLOTS.bar()} />
      </div>
      <div class={SLOTS.content()} data-slot="slide-to-confirm-content">
        <div aria-hidden="true" class={SLOTS.row()}>
          <div class={SLOTS.label()} data-slide-label="" data-slot="slide-to-confirm-label">
            <span class={SLOTS.text()} data-slide-text="">
              {failure() || local.label}
            </span>
          </div>
          <div class={SLOTS.hint()} data-slide-hint="">
            <Icon icon={ChevronRight} />
            <Icon icon={ChevronRight} />
            <Icon icon={ChevronRight} />
          </div>
        </div>
        <div aria-hidden="true" class={SLOTS.glow()} data-slide-glow="" />
        <div aria-hidden="true" class={SLOTS.window()}>
          <div class={SLOTS.fill()} data-slide-fill="" />
          <span class={SLOTS.action()} data-slide-action="" data-slot="slide-to-confirm-action">
            <span class={SLOTS.actionLabel()}>{local.actionLabel}</span>
          </span>
        </div>
        <div
          aria-disabled={local.isDisabled || state() !== "idle" ? "true" : undefined}
          aria-label={failure() || local.label}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={0}
          aria-valuetext="0%"
          class={SLOTS.thumb()}
          data-rk={KEYS}
          data-slide-thumb=""
          data-slot="slide-to-confirm-thumb"
          role="slider"
          tabIndex={local.isDisabled ? -1 : 0}
        >
          {local.icon ?? <Icon icon={ArrowRight} class={SLOTS.arrow()} />}
        </div>
      </div>
      <div aria-hidden="true" class={SLOTS.end()} data-slot="slide-to-confirm-end">
        <SpinnerRoot class={SLOTS.spinner()} color="current" aria-label={undefined} role="presentation" />
        <div class={SLOTS.result()} data-slide-result="">
          <Icon icon={Check} class={SLOTS.check()} />
          <span class={SLOTS.resultLabel()} data-slide-result-label="">
            {local.doneLabel ?? "Done"}
          </span>
        </div>
      </div>
      <span class={SLOTS.status()} role="status" data-slot="slide-to-confirm-status">
        {said()}
      </span>
    </div>
  );
};

export { SlideToConfirmRoot };
export type { SlideToConfirmRootProps };
