import {
  cancelSpeech,
  finishSpeech,
  isSpeechStopped,
  retrySpeech,
  speechPress,
  speechPressStart,
} from "@rivetjs/cdk/speech-input";
import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, LoaderCircle, Mic, MicOff, X } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotContent } from "../../utils/slot-content.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { hiddenUnless, isHold, slotsFor, useSpeech } from "./context.ts";
import type { SpeechInputSlot } from "./types.ts";

/** What the control decides about its buttons, so an app cannot. */
type OwnButtonProps = "onPress" | "onPressStart" | "children" | "class";

/** Props of our buttons, which take every other prop of `Button`. */
export interface SpeechInputButtonProps extends Omit<ButtonRootProps, OwnButtonProps> {
  /** Replaces the icon (or the text of `RetryButton`); a function gets the state, for an icon that follows it. */
  children?: SpeechInputSlot;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Busy while the text is on its way: `isPending` belongs to the control. */
export type SpeechInputConfirmButtonProps = Omit<SpeechInputButtonProps, "isPending">;

/** The microphone: starts a dictation, and in hold mode records while it is down. */
export const SpeechInputTrigger = (props: SpeechInputButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isDisabled", "onContextMenu"]);
  const context = useSpeech("SpeechInput.Trigger");
  const { controls, label, root, state, variant } = context;
  const slots = slotsFor(variant);
  /** A held button has to stay under the finger; a pressed one gives its place to Cancel. */
  const isShown = (): boolean =>
    isHold(context) || !["recording", "transcribing"].includes(controls.status());
  /** Says what the next press does. */
  const name = (): string => {
    const status = controls.status();
    if (status === "requesting") return label("cancel");
    return label(status === "recording" ? "stop" : "dictate");
  };
  return (
    <ButtonRoot
      variant={variant === "composer" ? "ghost" : "primary"}
      size={variant === "composer" ? "sm" : "md"}
      isIconOnly
      aria-label={name}
      {...rest}
      class={composeSlotClassName(slots.trigger, local.class)}
      isDisabled={!!(state.props.isDisabled || local.isDisabled)}
      data-hidden={() => hiddenUnless(isShown())}
      data-slot="speech-input-trigger"
      data-speech-trigger=""
      onPressStart={(event) => speechPressStart(state, event.pointerType, root())}
      onPress={() => speechPress(state, root())}
      onContextMenu={(event) => {
        appFirst(local.onContextMenu, event);
        // A long touch would open the browser's menu in the middle of a sentence.
        if (isHold(context)) event.preventDefault();
      }}
    >
      {slotContent(context.controls, local.children, () => (
        <span class={slots.icons()} aria-hidden="true">
          <Icon icon={Mic} size={16} data-icon="mic" />
          <Icon icon={MicOff} size={16} data-icon="off" />
          <Icon icon={LoaderCircle} size={16} data-icon="wait" />
        </span>
      ))}
    </ButtonRoot>
  );
};

/** Throws the recording or the text on its way away. */
export const SpeechInputCancelButton = (props: SpeechInputButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("SpeechInput.CancelButton");
  const { controls, label, root, state, variant } = context;
  /** Tells whether there is something to throw away, and no finger on the microphone. */
  const isShown = (): boolean => {
    const status = controls.status();
    return status === "transcribing" || (status === "recording" && !isHold(context));
  };
  return (
    <ButtonRoot
      variant={variant === "composer" ? "ghost" : "tertiary"}
      size={variant === "composer" ? "sm" : "md"}
      isIconOnly
      aria-label={label("cancel")}
      {...rest}
      class={composeSlotClassName(slotsFor(variant).cancelButton, local.class)}
      data-hidden={() => hiddenUnless(isShown())}
      data-slot="speech-input-cancel-button"
      onPress={() => cancelSpeech(state, root())}
    >
      {slotContent(context.controls, local.children, () => (
        <Icon icon={X} size={16} aria-hidden="true" />
      ))}
    </ButtonRoot>
  );
};

/** Ends the recording and sends it. Busy until the text is there. */
export const SpeechInputConfirmButton = (props: SpeechInputConfirmButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("SpeechInput.ConfirmButton");
  const { controls, label, root, state, variant } = context;
  const slots = slotsFor(variant);
  /** Tells whether the text is on its way. */
  const isBusy = (): boolean => controls.status() === "transcribing";
  /** Tells whether there is a recording to end. Letting go ends a held one. */
  const isShown = (): boolean => !isHold(context) && (isBusy() || controls.status() === "recording");
  return (
    <ButtonRoot
      variant="primary"
      size={variant === "composer" ? "sm" : "md"}
      isIconOnly
      aria-label={() => label(isBusy() ? "transcribing" : "stop")}
      {...rest}
      class={composeSlotClassName(slots.confirmButton, local.class)}
      isPending={isBusy}
      data-hidden={() => hiddenUnless(isShown())}
      data-slot="speech-input-confirm-button"
      data-speech-confirm=""
      onPress={() => void finishSpeech(state, root())}
    >
      {slotContent(context.controls, local.children, () => (
        <span class={slots.icons()} aria-hidden="true">
          <Icon icon={Check} size={16} data-icon="done" />
          <Icon icon={LoaderCircle} size={16} data-icon="wait" />
        </span>
      ))}
    </ButtonRoot>
  );
};

/** Tries again after an error: sends the kept recording, or records anew. */
export const SpeechInputRetryButton = (props: SpeechInputButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isDisabled"]);
  const context = useSpeech("SpeechInput.RetryButton");
  const { controls, label, root, state, variant } = context;
  /** Tells whether a press helps. In hold mode one records anew with the microphone itself. */
  const isShown = (): boolean =>
    isSpeechStopped(controls.status()) && (!isHold(context) || controls.status() === "failed");
  return (
    <ButtonRoot
      variant="tertiary"
      size="sm"
      {...rest}
      class={composeSlotClassName(slotsFor(variant).retryButton, local.class)}
      isDisabled={!!(state.props.isDisabled || local.isDisabled)}
      data-hidden={() => hiddenUnless(isShown())}
      data-slot="speech-input-retry-button"
      onPress={() => retrySpeech(state, root())}
    >
      {slotContent(context.controls, local.children, () => (
        <>{label("tryAgain")}</>
      ))}
    </ButtonRoot>
  );
};
