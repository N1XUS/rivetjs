import { requestMicrophone, toggleMicMuted } from "@rivetjs/cdk/mic-selector";
import type { MicrophoneStatus } from "@rivetjs/cdk/mic-selector";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert, LoaderCircle, Mic, MicOff } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { slotContent } from "../../utils/slot-content.ts";
import { ButtonRoot } from "../button/button.tsx";
import { adviceOf } from "./advice.ts";
import type { Advice } from "./advice.ts";
import { slotsFor, useMic } from "./context.ts";
import type { MicSelectorSlot } from "./types.ts";

// Tells the build that `slotsFor` gives only our own classes. Without it tailwind-merge comes along, 9 KB.
// @rivet-class-resolvers slotsFor

/** What the function child of the status gets. */
export interface MicSelectorStatusState {
  /** `undefined` when the microphone just works; `"ready"` with a text means muted. */
  status: () => MicrophoneStatus | undefined;
  /** What is wrong and what to do about it. */
  text: () => string;
  /** Label of the button that helps, when one does. */
  action: () => string | undefined;
  /** What that button does: asks the browser, or unmutes. */
  press: () => void;
}

/** Props of the status, which takes every attribute of a `div`. */
export interface MicSelectorStatusProps extends ElementProps<"div"> {
  /** Replaces the icon, the text and the button; a function gets them. What it shows is announced. */
  children?: MicSelectorSlot<MicSelectorStatusState>;
}

const STATUS_ICONS = {
  prompt: Mic,
  requesting: LoaderCircle,
  ready: MicOff,
  denied: MicOff,
  empty: MicOff,
  unavailable: CircleAlert,
  unsupported: CircleAlert,
} as const;

/** Says what keeps the microphone from working, with a button that helps. Empty when it works. */
export const MicSelectorStatus = (props: MicSelectorStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useMic("MicSelector.Status");
  const { state } = context;
  const slots = slotsFor(context.variant);
  /** Reads what to say and what to offer right now. */
  const advice = (): Advice | undefined => adviceOf(context);
  const item: MicSelectorStatusState = {
    status: () => advice()?.status,
    text: () => advice()?.text ?? "",
    action: () => advice()?.action,
    press() {
      if (advice()?.isUnmute) toggleMicMuted(state);
      else requestMicrophone(state);
    },
  };
  /** Draws the icon anew for each status. */
  const icon = (): Content => {
    const status = item.status();
    return status ? <Icon icon={STATUS_ICONS[status]} size={16} aria-hidden="true" /> : null;
  };
  // One live region: the text of ours, or the whole part when the app draws it.
  const isDrawnByApp = local.children !== undefined && local.children !== null;
  return (
    <div
      {...rest}
      role={isDrawnByApp ? "status" : (rest.role as "status" | undefined)}
      class={composeSlotClassName(slots.status, local.class)}
      data-status={item.status()}
      data-slot="mic-selector-status"
    >
      {slotContent(item, local.children, () => (
        <>
          {item.status() ? <span class={slots.statusIcon()}>{icon()}</span> : null}
          <p class={slots.statusText()} role={isDrawnByApp ? undefined : "status"}>
            {item.text()}
          </p>
          {item.action() ? (
            <ButtonRoot
              size="sm"
              variant={item.status() === "prompt" ? "primary" : "secondary"}
              class={slots.statusAction()}
              onPress={() => item.press()}
            >
              {item.action()}
            </ButtonRoot>
          ) : null}
        </>
      ))}
    </div>
  );
};
