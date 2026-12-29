import {
  isMicDisconnected,
  isMicListOpen,
  isMicMuted,
  micSelection,
  setMicListOpen,
} from "@rivetjs/cdk/mic-selector";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert, Mic, MicOff } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { slotContent } from "../../utils/slot-content.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { nameOf, slotsFor, useMic } from "./context.ts";
import type { MicSelectorSlot } from "./types.ts";

/** Props of the name, which takes every attribute of a `span`. */
export type MicSelectorValueProps = PartProps<"span">;
/** Props of the arrow, which takes every attribute of a `span`. */
export type MicSelectorIndicatorProps = ElementProps<"span">;
/** Props of the warning, which takes every attribute of a `span`. */
export type MicSelectorAlertProps = PartProps<"span">;

/** What the function child of the trigger gets. */
export interface MicSelectorTriggerState {
  /** Name of the picked microphone. */
  name: () => string;
  /** Whether the picked microphone is unplugged. */
  isDisconnected: () => boolean;
  /** Whether the microphone is muted, by the app or here. */
  isMuted: () => boolean;
  /** Whether the list of microphones is open. */
  isOpen: () => boolean;
}

/** Props of the trigger, which takes every prop of `Button` but the press. */
export interface MicSelectorTriggerProps extends Omit<ButtonRootProps, "onPress" | "children" | "class"> {
  /**
   * Replaces `Alert`, `Value` and `Indicator` (or the icon of the `"icon"` variant); a function gets the state. The name for a
   * screen reader stays.
   */
  children?: MicSelectorSlot<MicSelectorTriggerState>;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Opens and closes the list. Its name says which microphone is picked, and what is wrong with it. */
export const MicSelectorTrigger = (props: MicSelectorTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isDisabled"]);
  const context = useMic("MicSelector.Trigger");
  const { label, state, variant } = context;
  const slots = slotsFor(variant);
  const isIcon = variant === "icon";
  const item: MicSelectorTriggerState = {
    name: () => nameOf(context, micSelection(state)),
    isDisconnected: () => isMicDisconnected(state),
    isMuted: () => isMicMuted(state),
    isOpen: () => isMicListOpen(state),
  };
  /** Writes the name for a screen reader, such as "Microphone: Yeti Nano, disconnected". */
  const spokenName = (): string => {
    const parts = [`${label("microphone")}: ${item.name()}`];
    if (item.isDisconnected()) parts.push(label("disconnectedState"));
    // The other variants have a mute button, which says it.
    if (isIcon && item.isMuted()) parts.push(label("mutedState"));
    return parts.filter(Boolean).join(", ");
  };
  return (
    <ButtonRoot
      variant={variant === "select" ? "outline" : "tertiary"}
      isIconOnly={isIcon}
      aria-label={spokenName}
      {...rest}
      class={composeSlotClassName(slots.trigger, local.class)}
      isDisabled={!!(local.isDisabled || state.props.isDisabled)}
      aria-haspopup="dialog"
      aria-expanded={() => isMicListOpen(state)}
      data-slot="mic-selector-trigger"
      onPress={() => setMicListOpen(state, !isMicListOpen(state))}
    >
      {slotContent(item, local.children, () =>
        isIcon ? (
          <span class={slots.muteIcon()} aria-hidden="true">
            <Icon icon={Mic} size={16} data-icon="on" />
            <Icon icon={MicOff} size={16} data-icon="off" />
          </span>
        ) : (
          <>
            <MicSelectorAlert />
            <MicSelectorValue />
            <MicSelectorIndicator />
          </>
        ),
      )}
    </ButtonRoot>
  );
};

/** Name of the picked microphone, cut when there is no room. */
export const MicSelectorValue = (props: MicSelectorValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useMic("MicSelector.Value");
  return (
    <span {...rest} class={composeSlotClassName(slotsFor(context.variant).value, local.class)}>
      {local.children ?? nameOf(context, micSelection(context.state))}
    </span>
  );
};

/** The arrow that turns while the list is open. */
export const MicSelectorIndicator = (props: MicSelectorIndicatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { state, variant } = useMic("MicSelector.Indicator");
  return (
    <span
      {...rest}
      class={composeSlotClassName(slotsFor(variant).indicator, local.class)}
      aria-hidden="true"
      data-open={isMicListOpen(state) ? "true" : undefined}
    />
  );
};

/** Only there while the picked microphone is unplugged. */
export const MicSelectorAlert = (props: MicSelectorAlertProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { state, variant } = useMic("MicSelector.Alert");
  const slots = slotsFor(variant);
  /** Draws our icon, or a box around what the app gives. */
  const content = (): Content =>
    local.children === undefined ? (
      <Icon
        icon={CircleAlert}
        size={16}
        class={composeSlotClassName(slots.alertIcon, local.class)}
        aria-hidden="true"
      />
    ) : (
      <span {...rest} class={composeSlotClassName(slots.alertIcon, local.class)} aria-hidden="true">
        {local.children}
      </span>
    );
  return <>{isMicDisconnected(state) ? content() : null}</>;
};
