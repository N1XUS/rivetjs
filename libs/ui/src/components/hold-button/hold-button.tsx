import { attachHoldButton } from "@rivetjs/cdk/hold-button";
import type { HoldButtonController, HoldButtonState } from "@rivetjs/cdk/hold-button";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { holdButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
import type { HoldButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { createControllerOptions } from "./controller-options.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { HoldButtonLabels, LabelOf } from "./labels.ts";
import { HoldButtonTime } from "./time.tsx";

const SLOTS = holdButtonVariants();

/** What an app can pass. Without `onClick`: a click comes from a short press too, and that must not do anything. */
export interface HoldButtonRootProps extends Omit<ElementProps<"button">, "disabled" | "onClick"> {
  /** What it does: "Delete project". With `variant="ring"` an icon; give it an `aria-label` then. */
  children?: Content;
  /** Stands before the label, usually an icon. */
  icon?: Content;
  /** Stands before "Done". `null`: none. @default a check */
  doneIcon?: Content | null;
  /** The words, for another language or another tone. */
  labels?: Partial<HoldButtonLabels>;
  /** Held long enough. While the promise is open the button stays filled. */
  onHold?: () => unknown;
  /** Called with every change. `error` comes with `idle` when `onHold` failed. */
  onStateChange?: (state: HoldButtonState, error?: unknown) => void;
  /** How long to hold, in milliseconds. @default 1100 */
  duration?: number;
  /** How long the answer stays, in milliseconds. `Infinity` keeps it. @default 1600 */
  resetAfter?: number;
  /** `"ring"`: a round button with an icon, the time runs around it. @default "fill" */
  variant?: HoldButtonVariants["variant"];
  /** Color of the fill, which says how serious it is. @default "danger" */
  color?: HoldButtonVariants["color"];
  /** Height and text size, as on `Button`. @default "md" */
  size?: HoldButtonVariants["size"];
  /** Makes the button as wide as the element around it. */
  isFullWidth?: boolean;
  /** Keeps people from holding, also in the middle of it. */
  isDisabled?: boolean;
  /** Turns off the vibration when the time is over. */
  isSilent?: boolean;
}

/** Keys a page that is still starting must not act on itself. */
const KEYS = "Enter Space";

/** A button that has to be held, for things that cannot be taken back. */
export const HoldButtonRoot = (props: HoldButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "color",
    "doneIcon",
    "duration",
    "icon",
    "isDisabled",
    "isFullWidth",
    "isSilent",
    "labels",
    "onHold",
    "onKeyDown",
    "onKeyUp",
    "onPointerDown",
    "onStateChange",
    "ref",
    "resetAfter",
    "size",
    "variant",
  ]);
  const button = createRef<HTMLButtonElement>();
  const message = signal("");
  /** Looks up a text: the one of the app, or ours. */
  const label: LabelOf = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];
  let attached: HoldButtonController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const controller = (): HoldButtonController | undefined =>
    untrack(() => {
      const element = button();
      if (!element) return undefined;
      return (attached ??= attachHoldButton(element, createControllerOptions(local, message, label)));
    });
  clientEffect(() => void controller(), { when: "interaction" });
  onCleanup(() => attached?.destroy());

  /** Starts to hold, after the handler of the app. */
  const press = (event: PointerEvent): void => {
    appFirst(local.onPointerDown, event);
    controller()?.press(event);
  };
  /** Starts to hold with Space or Enter, unless the app has stopped the event. */
  const keyDown = (event: KeyboardEvent): void => {
    if (appFirst(local.onKeyDown, event)) controller()?.key(event);
  };
  /** Lets go. The app cannot stop this: the key is up. */
  const keyUp = (event: KeyboardEvent): void => {
    appFirst(local.onKeyUp, event);
    controller()?.key(event);
  };
  return (
    <>
      <button
        type="button"
        aria-description={label("hint")}
        data-slot="hold-button"
        {...rest}
        ref={(element) => {
          (button as unknown as Signal<HTMLElement>).set(element);
          bindRef(element, local.ref as never);
        }}
        class={holdButtonVariants({
          color: local.color,
          isFullWidth: local.isFullWidth,
          size: local.size,
          variant: local.variant,
        }).base({ class: local.class })}
        data-hold-button=""
        data-rk={KEYS}
        disabled={local.isDisabled}
        onPointerDown={press}
        onKeyDown={keyDown}
        onKeyUp={keyUp}
        onClick={(event) => controller()?.click(event)}
      >
        <span class={SLOTS.labels()} data-hold-labels="" data-slot="hold-button-labels">
          <span class={SLOTS.label()} data-slot="hold-button-label">
            {local.icon}
            {local.children}
          </span>
          <span aria-hidden="true" class={SLOTS.hint()} data-slot="hold-button-hint">
            {label("hint")}
          </span>
          <span aria-hidden="true" class={SLOTS.done()} data-slot="hold-button-done">
            {local.doneIcon === undefined ? <Icon icon={Check} /> : local.doneIcon}
            <span class={SLOTS.doneLabel()}>{label("done")}</span>
          </span>
        </span>
        <HoldButtonTime variant={local.variant} />
      </button>
      <span class={SLOTS.status()} role="status" data-slot="hold-button-status">
        {message()}
      </span>
    </>
  );
};
