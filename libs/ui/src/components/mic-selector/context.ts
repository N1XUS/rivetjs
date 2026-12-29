import {
  isMicDisconnected,
  isMicListOpen,
  isMicMuted,
  micOptions,
  micSelection,
  micStatus,
  requestMicrophone,
  selectMicrophone,
  setMicListOpen,
  toggleMicMuted,
} from "@rivetjs/cdk/mic-selector";
import type { MicrophoneOption, MicSelectorState } from "@rivetjs/cdk/mic-selector";
import { createContext, useContext } from "@rivetjs/reactivity";

import { micSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";
import type { MicSelectorLabels } from "./labels.ts";
import type { MicSelectorControls, MicSelectorVariant } from "./types.ts";

/** What the root shares with its parts, more than an app gets. */
export interface MicSelectorContextValue {
  /** State of the selector, for the functions of the cdk. */
  state: MicSelectorState;
  /** The element of the root, which the popover stands under. */
  root: () => HTMLElement | null | undefined;
  /** How the control looks, which decides the classes of all parts. */
  variant: MicSelectorVariant;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof MicSelectorLabels>(key: K) => MicSelectorLabels[K];
}

export const MicSelectorContext = createContext<MicSelectorContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useMic = (part: string): MicSelectorContextValue => {
  const context = useContext(MicSelectorContext);
  if (!context) throw new Error(`${part} outside MicSelector`);
  return context;
};

/** The selector around a component of yours: what is picked, and the actions of our buttons. */
export const useMicSelector = (): MicSelectorControls => {
  const { state } = useMic("useMicSelector");
  const controls: MicSelectorControls = {
    selected: () => micSelection(state),
    options: () => micOptions(state),
    status: () => micStatus(state),
    isMuted: () => isMicMuted(state),
    isOpen: () => isMicListOpen(state),
    isDisconnected: () => isMicDisconnected(state),
    select: (id) => selectMicrophone(state, id),
    toggleMuted: () => toggleMicMuted(state),
    setOpen: (isOpen) => setMicListOpen(state, isOpen),
    request: () => requestMicrophone(state),
  };
  return controls;
};

/** Names an option: as the system does, or "Microphone" while the browser hides the names. */
export const nameOf = ({ label }: MicSelectorContextValue, option: MicrophoneOption): string =>
  option.id === null ? label("systemDefault") : (option.device?.label ?? label("microphone"));

const SLOTS: Partial<Record<MicSelectorVariant, ReturnType<typeof micSelectorVariants>>> = {};

/** The classes of all parts for a variant, worked out once. */
export const slotsFor = (variant: MicSelectorVariant): ReturnType<typeof micSelectorVariants> =>
  (SLOTS[variant] ??= micSelectorVariants({ variant }));
