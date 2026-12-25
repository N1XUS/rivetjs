// HoldButton: a button that has to be held, for things that cannot be taken back.
// Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachHoldButton` of `@rivetjs/cdk/hold-button`; this file is markup, labels and what is announced.
// - While it is held a copy of the labels, in the colours of the fill, stands on the layer that comes in. The controller makes it:
//   content given as JSX exists once and cannot be rendered in two places.
// - All labels lie in one grid cell, so the button keeps its width when they change.
import { attachHoldButton } from "@rivetjs/cdk/hold-button";
import type { HoldButtonController, HoldButtonState } from "@rivetjs/cdk/hold-button";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Icon } from "@rivetjs/kit/icon";
import { Check } from "lucide";

import { holdButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
import type { HoldButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = holdButtonVariants();

interface HoldButtonRootProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "disabled" | "onClick"> {
  /** What it does: "Delete project". With `variant="ring"` an icon; give it an `aria-label` then. */
  children?: Content;
  /** Before the label. */
  icon?: Content;
  /**
   * Shown and said after a press that was too short.
   *
   * @default "Press and hold"
   */
  hintLabel?: string;
  /**
   * Shown and said when it happened.
   *
   * @default "Done"
   */
  doneLabel?: string;
  /** Said when the promise of `onHold` was rejected. @default "That did not work" */
  errorLabel?: string;
  /** Held long enough. While the promise is open the button stays filled. */
  onHold?: () => unknown;
  onStateChange?: (state: HoldButtonState, error?: unknown) => void;
  /** How long to hold, in milliseconds. @default 1100 */
  duration?: number;
  /** How long the answer stays, in milliseconds. `Infinity` keeps it. @default 1600 */
  resetAfter?: number;
  /** `"ring"`: a round button with an icon, the time runs around it. @default "fill" */
  variant?: HoldButtonVariants["variant"];
  /** @default "danger" */
  color?: HoldButtonVariants["color"];
  /** @default "md" */
  size?: HoldButtonVariants["size"];
  isFullWidth?: boolean;
  isDisabled?: boolean;
  /** No vibration at the end. */
  isSilent?: boolean;
  class?: string;
}

/** Keys a page that is still starting must not act on itself. */
const KEYS = "Enter Space";

const HoldButtonRoot = (props: HoldButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "color",
    "doneLabel",
    "duration",
    "errorLabel",
    "hintLabel",
    "icon",
    "isDisabled",
    "isFullWidth",
    "isSilent",
    "onHold",
    "onStateChange",
    "resetAfter",
    "size",
    "variant",
  ]);
  const button = createRef<HTMLButtonElement>();
  const message = signal("");
  const hint = (): string => local.hintLabel ?? "Press and hold";
  const done = (): string => local.doneLabel ?? "Done";
  let hold: HoldButtonController | undefined;
  const attach = (): HoldButtonController | undefined =>
    untrack(() => {
      const element = button();
      if (!element) return undefined;
      return (hold ??= attachHoldButton(element, {
        get duration() {
          return untrack(() => local.duration);
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get resetAfter() {
          return untrack(() => local.resetAfter);
        },
        onHold: () => local.onHold?.(),
        onStateChange: (state, error) => {
          message.set(state === "hint" ? hint() : state === "done" ? done() : error !== undefined ? (local.errorLabel ?? "That did not work") : "");
          local.onStateChange?.(state, error);
        },
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => hold?.destroy());
  return (
    <>
      <button
        type="button"
        aria-description={hint()}
        {...rest}
        ref={button}
        class={holdButtonVariants({ color: local.color, isFullWidth: local.isFullWidth, size: local.size, variant: local.variant }).base({
          class: local.class,
        })}
        data-hold-button=""
        data-rk={KEYS}
        data-slot="hold-button"
        disabled={local.isDisabled}
        onPointerDown={(event) => attach()?.press(event)}
        onKeyDown={(event) => attach()?.key(event)}
        onKeyUp={(event) => attach()?.key(event)}
        onClick={(event) => attach()?.click(event)}
      >
        <span class={SLOTS.labels()} data-hold-labels="" data-slot="hold-button-labels">
          <span class={SLOTS.label()} data-slot="hold-button-label">
            {local.icon}
            {local.children}
          </span>
          <span aria-hidden="true" class={SLOTS.hint()} data-slot="hold-button-hint">
            {hint()}
          </span>
          <span aria-hidden="true" class={SLOTS.done()} data-slot="hold-button-done">
            <Icon icon={Check} />
            <span class={SLOTS.doneLabel()}>{done()}</span>
          </span>
        </span>
        {local.variant === "ring" ? (
          <>
            <span aria-hidden="true" class={SLOTS.ring()} data-hold-ring="first">
              <span class={SLOTS.arc()} />
            </span>
            <span aria-hidden="true" class={SLOTS.ring()} data-hold-ring="second">
              <span class={SLOTS.arc()} />
            </span>
          </>
        ) : (
          <span aria-hidden="true" class={SLOTS.fill()} data-hold-fill="" data-slot="hold-button-fill">
            <span class={SLOTS.fillContent()} data-hold-fill-content="" />
          </span>
        )}
      </button>
      <span class={SLOTS.status()} role="status" data-slot="hold-button-status">
        {message()}
      </span>
    </>
  );
};

export { HoldButtonRoot };
export type { HoldButtonRootProps };
