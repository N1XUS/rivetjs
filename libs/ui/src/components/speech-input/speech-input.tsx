// SpeechInput: talk instead of typing. One button that becomes a recorder with a level, a clock, Cancel and Done.
// Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Behaviour (steps, microphone, silence, limits, retry, hold, focus) = `@rivetjs/cdk/speech-input`; this file is markup,
//   classes and words.
// - Every part is in the server markup and shows itself by status: a part that is not needed is `data-hidden` (out of the tab
//   order and the accessibility tree through `visibility`), so parts trade places with a transition, never with a cut. Only the
//   waveform joins with the first dictation: before that it has nothing to draw.
// - One polite live region says each step once; the visible texts are not live.
import { visuallyHidden } from "@rivetjs/cdk/a11y";
import {
  cancelSpeech,
  createSpeechState,
  disposeSpeech,
  finishSpeech,
  isSpeechActive,
  isSpeechStopped,
  retrySpeech,
  speechKeyDown,
  speechPress,
  speechPressStart,
  speechShortcutKeyDown,
  speechStatus,
  speechVoice,
} from "@rivetjs/cdk/speech-input";
import type { SpeechInputMode, SpeechInputStatus, SpeechStart, SpeechState, SpeechStateProps, SpeechTake } from "@rivetjs/cdk/speech-input";
import { formatDuration } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, useContext } from "@rivetjs/reactivity";
import { Provider, clientEvent, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, LoaderCircle, Mic, MicOff, X } from "lucide";

import { speechInputVariants } from "../../../styles/src/components/speech-input/index.ts";
import type { SpeechInputVariants } from "../../../styles/src/components/speech-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { WaveformRoot } from "../waveform/waveform.tsx";
import type { WaveformRootProps } from "../waveform/waveform.tsx";

/* -------------------------------------------------------------------------------------------------
 * Words
 * -----------------------------------------------------------------------------------------------*/
interface SpeechInputLabels {
  dictate: string;
  /** Beside the button before the first dictation. */
  hint: string;
  /** The same in hold mode. */
  holdHint: string;
  allow: string;
  recording: string;
  stop: string;
  /** While the button is held. */
  release: string;
  cancel: string;
  transcribing: string;
  tryAgain: string;
  denied: string;
  noSpeech: string;
  unavailable: string;
  failed: string;
  /** Countdown before the recording stops by itself. */
  stopping: (seconds: number) => string;
}

const LABELS: SpeechInputLabels = {
  dictate: "Dictate",
  hint: "Press the mic and speak",
  holdHint: "Hold the mic and speak",
  allow: "Allow microphone",
  recording: "Recording",
  stop: "Stop recording",
  release: "Release to stop",
  cancel: "Cancel dictation",
  transcribing: "Transcribing…",
  tryAgain: "Try again",
  denied: "Microphone access is off",
  noSpeech: "No speech detected",
  unavailable: "Microphone unavailable",
  failed: "Could not transcribe",
  stopping: (seconds) => `Stopping in ${seconds}`,
};

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/
type SpeechInputVariant = NonNullable<SpeechInputVariants["variant"]>;

interface SpeechInputContextValue {
  state: SpeechState;
  root: () => HTMLElement | null | undefined;
  variant: SpeechInputVariant;
  words: () => Partial<SpeechInputLabels> | undefined;
  spacing: WaveformRootProps["spacing"];
}

const SpeechInputContext = createContext<SpeechInputContextValue | null>(null);

const useSpeech = (part: string): SpeechInputContextValue => {
  const context = useContext(SpeechInputContext);
  if (!context) throw new Error(`SpeechInput.${part} must be inside a SpeechInput`);
  return context;
};

const word = <K extends keyof SpeechInputLabels>(context: SpeechInputContextValue, key: K): SpeechInputLabels[K] => context.words()?.[key] ?? LABELS[key];

const SLOTS: Partial<Record<SpeechInputVariant, ReturnType<typeof speechInputVariants>>> = {};
const slotsFor = (variant: SpeechInputVariant): ReturnType<typeof speechInputVariants> => (SLOTS[variant] ??= speechInputVariants({ variant }));

const isHold = (context: SpeechInputContextValue): boolean => context.state.props.mode === "hold";
/** `data-hidden` of a part that shows only for some steps. */
const hiddenUnless = (isShown: boolean): "true" | undefined => (isShown ? undefined : "true");

const STEP_WORDS = {
  requesting: "allow",
  transcribing: "transcribing",
  denied: "denied",
  "no-speech": "noSpeech",
  unavailable: "unavailable",
  failed: "failed",
} as const satisfies Partial<Record<SpeechInputStatus, keyof SpeechInputLabels>>;

/** The sentence of a step, `""` for the steps that speak through other parts. */
const stepText = (context: SpeechInputContextValue): string => {
  const status = speechStatus(context.state);
  if (status === "ready") return context.state.text();
  return status in STEP_WORDS ? (word(context, STEP_WORDS[status as keyof typeof STEP_WORDS]) as string) : "";
};

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/
interface SpeechInputRootProps extends SpeechStateProps, Omit<JSX.IntrinsicElements["div"], "class" | "children" | "onError" | "onCancel"> {
  /**
   * `"capsule"`: stands alone, with a hint and the last text. `"composer"`: a mic button for a toolbar (`PromptInput`) that
   * takes the free width while it records.
   *
   * @default "capsule"
   */
  variant?: SpeechInputVariant;
  /** Key combination for the whole page, e.g. `"mod+shift+d"` (`mod` = Command on a Mac, Control elsewhere). */
  shortcut?: string;
  /** Replaces the built-in English texts. */
  labels?: Partial<SpeechInputLabels>;
  /** Space between the bars of the level. `"tight"`: thin bars close together, and more of them. Read once. @default "default" */
  waveformSpacing?: WaveformRootProps["spacing"];
  class?: string;
  children?: Content;
}

const STATE_KEYS = [
  "mode",
  "silenceTimeout",
  "maxDuration",
  "onTranscribe",
  "onText",
  "deviceId",
  "getStream",
  "stream",
  "voice",
  "status",
  "isDisabled",
  "onStart",
  "onCancel",
  "onStatusChange",
  "onError",
] as const satisfies readonly (keyof SpeechStateProps)[];

/** `mod+shift+d` → `Meta+Shift+D Control+Shift+D`: the page is rendered before anyone knows the system. */
const ariaShortcut = (shortcut: string | undefined): string | undefined => {
  if (!shortcut) return undefined;
  const keys = shortcut.split("+").map((key) => key.charAt(0).toUpperCase() + key.slice(1));
  const with_ = (mod: string): string => keys.map((key) => (key === "Mod" ? mod : key)).join("+");
  return keys.includes("Mod") ? `${with_("Meta")} ${with_("Control")}` : keys.join("+");
};

const SpeechInputRoot = (props: SpeechInputRootProps): JSX.Element => {
  const [options, others] = splitLive(props, STATE_KEYS);
  const [local, rest] = splitLive(others, ["variant", "shortcut", "labels", "waveformSpacing", "class", "children"]);
  const root = createRef<HTMLDivElement>();
  const state = createSpeechState(options);
  const variant = local.variant ?? "capsule";
  const shortcut = local.shortcut;
  const context: SpeechInputContextValue = { state, root, variant, words: () => local.labels, spacing: local.waveformSpacing };
  onCleanup(() => disposeSpeech(state));
  // Page-wide once the page runs; it does not start a page by itself (`standalone: false`).
  if (shortcut)
    clientEvent(window, "keydown", (event: KeyboardEvent) => speechShortcutKeyDown(event, shortcut, state, root()), {
      preload: "interaction",
      standalone: false,
    });
  const announcement = (): string => {
    const status = speechStatus(state);
    if (status !== "recording") return stepText(context);
    // Said when the countdown starts, not every second.
    return state.countdown() > 0 ? word(context, "stopping")(3) : word(context, "recording");
  };
  const body = () => (
    <div
      role="group"
      aria-label={word(context, "dictate")}
      aria-keyshortcuts={ariaShortcut(shortcut)}
      {...rest}
      ref={root}
      class={composeSlotClassName(slotsFor(variant).base, local.class)}
      data-active={isSpeechActive(speechStatus(state)) || isSpeechStopped(speechStatus(state)) ? "true" : undefined}
      data-disabled={options.isDisabled ? "true" : undefined}
      data-mode={options.mode ?? "toggle"}
      data-slot="speech-input"
      data-status={speechStatus(state)}
      onKeyDown={(event: KeyboardEvent) => speechKeyDown(event, state, root())}
    >
      {local.children ?? <SpeechInputBar />}
      <span role="status" style={visuallyHidden} data-slot="speech-input-announcement">
        {announcement()}
      </span>
    </div>
  );
  return (
    <Provider token={SpeechInputContext} value={context}>
      {body()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Bar
 * -----------------------------------------------------------------------------------------------*/
interface SpeechInputBarProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  class?: string;
  children?: Content;
}

const SpeechInputBar = (props: SpeechInputBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("Bar");
  return (
    <div {...rest} class={composeSlotClassName(slotsFor(context.variant).bar, local.class)} data-slot="speech-input-bar">
      {local.children ?? (
        <>
          <SpeechInputTrigger />
          <SpeechInputCancelButton />
          <SpeechInputLabel />
          <SpeechInputWaveform />
          <SpeechInputTimer />
          <SpeechInputRetryButton />
          <SpeechInputConfirmButton />
        </>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Buttons
 * -----------------------------------------------------------------------------------------------*/
interface SpeechInputButtonProps extends Omit<ButtonRootProps, "onPress" | "onPressStart" | "children" | "class"> {
  /** Replaces the icon (or the text of `RetryButton`). */
  children?: Content;
  class?: string;
}

const SpeechInputTrigger = (props: SpeechInputButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isDisabled"]);
  const context = useSpeech("Trigger");
  const { state, root } = context;
  const slots = slotsFor(context.variant);
  // A held button has to stay under the finger; a pressed one gives its place to Cancel.
  const isShown = (): boolean => isHold(context) || !["recording", "transcribing"].includes(speechStatus(state));
  const label = (): string => {
    const status = speechStatus(state);
    if (status === "requesting") return word(context, "cancel");
    return status === "recording" ? word(context, "stop") : word(context, "dictate");
  };
  return (
    <ButtonRoot
      variant={context.variant === "composer" ? "ghost" : "primary"}
      size={context.variant === "composer" ? "sm" : "md"}
      isIconOnly
      aria-label={label}
      {...rest}
      class={composeSlotClassName(slots.trigger, local.class)}
      isDisabled={!!(local.isDisabled ?? state.props.isDisabled)}
      data-hidden={() => hiddenUnless(isShown())}
      data-slot="speech-input-trigger"
      data-speech-trigger=""
      onPressStart={(event) => speechPressStart(state, event.pointerType, root())}
      onPress={() => speechPress(state, root())}
      onContextMenu={(event: Event) => {
        // A long touch would open the browser's menu in the middle of a sentence.
        if (isHold(context)) event.preventDefault();
      }}
    >
      {local.children ?? (
        <span class={slots.icons()} aria-hidden="true">
          <Icon icon={Mic} size={16} data-icon="mic" />
          <Icon icon={MicOff} size={16} data-icon="off" />
          <Icon icon={LoaderCircle} size={16} data-icon="wait" />
        </span>
      )}
    </ButtonRoot>
  );
};

const SpeechInputCancelButton = (props: SpeechInputButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("CancelButton");
  const { state, root } = context;
  const isShown = (): boolean => {
    const status = speechStatus(state);
    return status === "transcribing" || (status === "recording" && !isHold(context));
  };
  return (
    <ButtonRoot
      variant={context.variant === "composer" ? "ghost" : "tertiary"}
      size={context.variant === "composer" ? "sm" : "md"}
      isIconOnly
      aria-label={word(context, "cancel")}
      {...rest}
      class={composeSlotClassName(slotsFor(context.variant).cancelButton, local.class)}
      data-hidden={() => hiddenUnless(isShown())}
      data-slot="speech-input-cancel-button"
      onPress={() => cancelSpeech(state, root())}
    >
      {local.children ?? <Icon icon={X} size={16} aria-hidden="true" />}
    </ButtonRoot>
  );
};

const SpeechInputConfirmButton = (props: SpeechInputButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("ConfirmButton");
  const { state, root } = context;
  const slots = slotsFor(context.variant);
  const isBusy = (): boolean => speechStatus(state) === "transcribing";
  const isShown = (): boolean => !isHold(context) && (isBusy() || speechStatus(state) === "recording");
  return (
    <ButtonRoot
      variant="primary"
      size={context.variant === "composer" ? "sm" : "md"}
      isIconOnly
      aria-label={() => word(context, isBusy() ? "transcribing" : "stop")}
      {...rest}
      class={composeSlotClassName(slots.confirmButton, local.class)}
      isPending={isBusy}
      data-hidden={() => hiddenUnless(isShown())}
      data-slot="speech-input-confirm-button"
      data-speech-confirm=""
      onPress={() => void finishSpeech(state, root())}
    >
      {local.children ?? (
        <span class={slots.icons()} aria-hidden="true">
          <Icon icon={Check} size={16} data-icon="done" />
          <Icon icon={LoaderCircle} size={16} data-icon="wait" />
        </span>
      )}
    </ButtonRoot>
  );
};

const SpeechInputRetryButton = (props: SpeechInputButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useSpeech("RetryButton");
  const { state, root } = context;
  return (
    <ButtonRoot
      variant="tertiary"
      size="sm"
      {...rest}
      class={composeSlotClassName(slotsFor(context.variant).retryButton, local.class)}
      isDisabled={!!state.props.isDisabled}
      data-hidden={() => hiddenUnless(isSpeechStopped(speechStatus(state)) && !(isHold(context) && speechStatus(state) !== "failed"))}
      data-slot="speech-input-retry-button"
      onPress={() => retrySpeech(state, root())}
    >
      {local.children ?? word(context, "tryAgain")}
    </ButtonRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Texts
 * -----------------------------------------------------------------------------------------------*/
interface SpeechInputTextProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  class?: string;
}

const SpeechInputLabel = (props: SpeechInputTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useSpeech("Label");
  const { state } = context;
  // The composer has its own placeholder: there the label only speaks while something happens.
  const text = (): string => stepText(context) || word(context, isHold(context) ? "holdHint" : "hint");
  const isShown = (): boolean => {
    const status = speechStatus(state);
    return status !== "recording" && (context.variant === "capsule" || (status !== "idle" && status !== "ready"));
  };
  return (
    <span
      {...rest}
      class={composeSlotClassName(slotsFor(context.variant).label, local.class)}
      data-hidden={hiddenUnless(isShown())}
      data-hint={speechStatus(state) === "idle" ? "true" : undefined}
      data-slot="speech-input-label"
    >
      {text()}
    </span>
  );
};

const SpeechInputTimer = (props: SpeechInputTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useSpeech("Timer");
  const { state } = context;
  return (
    <span
      role="timer"
      {...rest}
      class={composeSlotClassName(slotsFor(context.variant).timer, local.class)}
      data-hidden={hiddenUnless(speechStatus(state) === "recording")}
      data-slot="speech-input-timer"
      data-stopping={state.countdown() > 0 ? "true" : undefined}
    >
      {state.countdown() > 0 ? word(context, "stopping")(state.countdown()) : formatDuration(state.seconds())}
    </span>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Waveform
 * -----------------------------------------------------------------------------------------------*/
interface SpeechInputWaveformProps extends Omit<WaveformRootProps, "variant" | "voice" | "state" | "class"> {
  class?: string;
}

const SpeechInputWaveform = (props: SpeechInputWaveformProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useSpeech("Waveform");
  const { state } = context;
  // Stays after the first dictation: it leaves with a fade, and the next dictation finds it ready.
  let wasUsed = false;
  const isUsed = (): boolean => (wasUsed ||= isSpeechActive(speechStatus(state)));
  return <>{isUsed() ? <SpeechInputWave {...rest} context={context} class={local.class} /> : null}</>;
};

const SpeechInputWave = (props: SpeechInputWaveformProps & { context: SpeechInputContextValue }): JSX.Element => {
  const [local, rest] = splitLive(props, ["context", "class"]);
  const context = local.context;
  const { state } = context;
  const isRecording = (): boolean => speechStatus(state) === "recording";
  return (
    <WaveformRoot
      spacing={context.spacing}
      {...rest}
      aria-hidden="true"
      class={composeSlotClassName(slotsFor(context.variant).waveform, local.class)}
      data-hidden={hiddenUnless(isRecording())}
      variant="live"
      voice={speechVoice(state)}
      state={isRecording() ? "listening" : "idle"}
    />
  );
};

export {
  SpeechInputRoot,
  SpeechInputBar,
  SpeechInputTrigger,
  SpeechInputLabel,
  SpeechInputTimer,
  SpeechInputWaveform,
  SpeechInputCancelButton,
  SpeechInputConfirmButton,
  SpeechInputRetryButton,
};
export type {
  SpeechInputRootProps,
  SpeechInputVariant,
  SpeechInputLabels,
  SpeechInputBarProps,
  SpeechInputButtonProps,
  SpeechInputTextProps,
  SpeechInputWaveformProps,
  SpeechInputMode,
  SpeechInputStatus,
  SpeechStart as SpeechInputStart,
  SpeechTake as SpeechInputTake,
};
