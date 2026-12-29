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
  speechShortcutKeyDown,
  speechStatus,
  startSpeech,
} from "@rivetjs/cdk/speech-input";
import type { SpeechStateProps } from "@rivetjs/cdk/speech-input";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEvent, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import type { WaveformRootProps } from "../waveform/waveform.tsx";
import { SpeechInputBar } from "./bar.tsx";
import { slotsFor, SpeechInputContext } from "./context.ts";
import type { SpeechInputContextValue } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { SpeechInputLabels } from "./labels.ts";
import { ariaShortcut } from "./shortcut.ts";
import { createAnnouncement } from "./step-text.ts";
import type { SpeechInputControls, SpeechInputVariant } from "./types.ts";

/** What an app passes to `SpeechInput`, beside the attributes of a `div`. */
export interface SpeechInputRootProps
  extends SpeechStateProps, Omit<PartProps<"div">, "onError" | "onCancel"> {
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
  /** Called once with the state and the actions, for a button of yours that stands somewhere else. Inside use `useSpeechInput`. */
  controlsRef?: (speech: SpeechInputControls) => void;
  /** The parts, in your order, with anything of yours between them. @default Bar */
  children?: PartProps<"div">["children"];
}

const STATE_PROPS = [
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

const ROOT_PROPS = [
  "variant",
  "shortcut",
  "labels",
  "waveformSpacing",
  "controlsRef",
  "class",
  "children",
  "onKeyDown",
  "ref",
] as const;

/** Talk instead of typing: one button that becomes a recorder. No microphone opens without a press. */
export const SpeechInputRoot = (props: SpeechInputRootProps): JSX.Element => {
  const [options, others] = splitLive(props, STATE_PROPS);
  const [local, rest] = splitLive(others, ROOT_PROPS);
  const root = createRef<HTMLDivElement>();
  const state = createSpeechState(options);
  const variant = local.variant ?? "capsule";
  const shortcut = local.shortcut;
  const controls: SpeechInputControls = {
    status: () => speechStatus(state),
    seconds: () => state.seconds(),
    countdown: () => state.countdown(),
    text: () => state.text(),
    start: () => void startSpeech(state, untrack(root)),
    finish: () => void finishSpeech(state, untrack(root)),
    cancel: () => cancelSpeech(state, untrack(root)),
    retry: () => retrySpeech(state, untrack(root)),
  };
  const context: SpeechInputContextValue = {
    controls,
    state,
    root,
    variant,
    label: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
    spacing: local.waveformSpacing,
  };
  const announcement = createAnnouncement(context);
  untrack(() => local.controlsRef?.(controls));
  onCleanup(() => disposeSpeech(state));
  // Page-wide once the page runs; it does not start a page by itself (`standalone: false`).
  if (shortcut)
    clientEvent(
      window,
      "keydown",
      (event: KeyboardEvent) => speechShortcutKeyDown(event, shortcut, state, root()),
      { preload: "interaction", standalone: false },
    );
  return (
    <Provider token={SpeechInputContext} value={context}>
      <div
        role="group"
        aria-label={context.label("dictate")}
        aria-keyshortcuts={ariaShortcut(shortcut)}
        {...rest}
        ref={(element) => {
          bindRef(element, root as never);
          bindRef(element, local.ref as never);
        }}
        class={composeSlotClassName(slotsFor(variant).base, local.class)}
        data-active={
          isSpeechActive(controls.status()) || isSpeechStopped(controls.status()) ? "true" : undefined
        }
        data-disabled={options.isDisabled ? "true" : undefined}
        data-mode={options.mode ?? "toggle"}
        data-slot="speech-input"
        data-status={controls.status()}
        onKeyDown={(event) => {
          if (appFirst(local.onKeyDown, event)) speechKeyDown(event, state, root());
        }}
      >
        {local.children ?? <SpeechInputBar />}
        <span role="status" style={visuallyHidden} data-slot="speech-input-announcement">
          {announcement()}
        </span>
      </div>
    </Provider>
  );
};
