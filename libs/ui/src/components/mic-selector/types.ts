import type { MicrophoneOption, MicrophoneStatus } from "@rivetjs/cdk/mic-selector";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { MicSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";

/** How the control looks: mute button with picker, a wide picker, or one round button. */
export type MicSelectorVariant = NonNullable<MicSelectorVariants["variant"]>;

/** What `useMicSelector()` gives a component of yours inside. */
export interface MicSelectorControls {
  /** The picked microphone; `id` is `null` for the system default. */
  selected: () => MicrophoneOption;
  /** The rows of the list: the system default, every device, and the picked one also while it is unplugged. */
  options: () => readonly MicrophoneOption[];
  /** Where the permission and the picked microphone stand. */
  status: () => MicrophoneStatus;
  /** Whether the microphone is muted, by the app or here. */
  isMuted: () => boolean;
  /** Whether the list of microphones is open. */
  isOpen: () => boolean;
  /** Whether the picked microphone is unplugged. */
  isDisconnected: () => boolean;
  /** Picks a microphone by id, `null` for the system default. */
  select: (id: string | null) => void;
  /** Mutes when the microphone is on, and turns it on otherwise. */
  toggleMuted: () => void;
  /** Opens or closes the list of microphones. */
  setOpen: (isOpen: boolean) => void;
  /** Asks the browser for the microphone. Call it from a press. */
  request: () => void;
}

/** What the function child of a part gets beside its state. */
interface SlotDrawing {
  /** Draws what we would, to put something beside it. */
  defaultChildren: () => Content;
}

/** Content of yours, or a function of the state. `defaultChildren()` is our drawing. */
export type MicSelectorSlot<S> = Content | ((state: S & SlotDrawing) => Content);
