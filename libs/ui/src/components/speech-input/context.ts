import type { SpeechState } from "@rivetjs/cdk/speech-input";
import { createContext, useContext } from "@rivetjs/reactivity";

import { speechInputVariants } from "../../../styles/src/components/speech-input/index.ts";
import type { WaveformRootProps } from "../waveform/waveform.tsx";
import type { SpeechInputLabels } from "./labels.ts";
import type { SpeechInputControls, SpeechInputVariant } from "./types.ts";

/** What the root shares with its parts, more than an app gets. */
export interface SpeechInputContextValue {
  /** State and actions, which an app can use too. */
  controls: SpeechInputControls;
  /** State of the dictation, for the functions of the cdk. */
  state: SpeechState;
  /** The element of the root, whose buttons the focus moves between. */
  root: () => HTMLElement | null | undefined;
  /** How the control looks, which decides the classes of all parts. */
  variant: SpeechInputVariant;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof SpeechInputLabels>(key: K) => SpeechInputLabels[K];
  /** Space between the bars of the level. */
  spacing: WaveformRootProps["spacing"];
}

export const SpeechInputContext = createContext<SpeechInputContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useSpeech = (part: string): SpeechInputContextValue => {
  const context = useContext(SpeechInputContext);
  if (!context) throw new Error(`${part} outside SpeechInput`);
  return context;
};

/** The step, the clock and the actions, for a component of yours inside. */
export const useSpeechInput = (): SpeechInputControls => useSpeech("useSpeechInput").controls;

const SLOTS: Partial<Record<SpeechInputVariant, ReturnType<typeof speechInputVariants>>> = {};

/** The classes of all parts for a variant, worked out once. */
export const slotsFor = (variant: SpeechInputVariant): ReturnType<typeof speechInputVariants> =>
  (SLOTS[variant] ??= speechInputVariants({ variant }));

/** Tells whether the microphone button is held while it records. */
export const isHold = ({ state }: SpeechInputContextValue): boolean => state.props.mode === "hold";

/** `data-hidden` of a part that shows only for some steps. */
export const hiddenUnless = (isShown: boolean): "true" | undefined => (isShown ? undefined : "true");
