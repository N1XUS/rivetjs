import type { Signal } from "@rivetjs/reactivity";

import type { ControlledState } from "../interactions/controllable.ts";
import type {
  Microphone,
  MicrophoneDevice,
  MicrophoneOptions,
  MicrophoneStatus,
  VoiceInput,
  VoiceSource,
} from "../voice/index.ts";

/** What `createMicSelectorState` can be told. */
export interface MicSelectorStateProps {
  /** Picked device, `null` for the system default: a value, a two-way Signal or an accessor. */
  deviceId?: string | null | Signal<string | null> | (() => string | null);
  /** Device picked at first, `null` for the system default. @default null */
  defaultDeviceId?: string | null;
  /** Called with the id to store, and the device when it is connected. */
  onDeviceChange?: (deviceId: string | null, device?: MicrophoneDevice) => void;
  /** Muted or not: a value, a two-way Signal or an accessor. */
  isMuted?: boolean | Signal<boolean> | (() => boolean);
  /** Whether the microphone is muted at first. @default false */
  defaultMuted?: boolean;
  /** Called when somebody mutes or unmutes. */
  onMuteChange?: (isMuted: boolean) => void;
  /** Your own device list. The selector then asks the browser for nothing. */
  devices?: readonly MicrophoneDevice[];
  /** Opens the preview stream in place of `getUserMedia`. The selector stops it when the list closes. */
  getStream?: MicrophoneOptions["getStream"];
  /** The stream your app uses already, for the level. It stays yours: it is never stopped. */
  stream?: MediaStream | null;
  /** Where the level comes from in place of a stream (`simulateVoice()` for a demo). */
  voice?: VoiceSource;
  /** Whether the list is open: a value, a two-way Signal or an accessor. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** Whether the list is open at first. @default false */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Shows this status in place of the one found out. */
  status?: MicrophoneStatus;
  /** Called when the microphone gets another status. */
  onStatusChange?: (status: MicrophoneStatus) => void;
  /** The browser's error behind `"denied"`, `"empty"`, `"unavailable"` and `"unsupported"`. */
  onError?: (error: unknown) => void;
  /** Whether nothing can be picked, muted or opened. @default false */
  isDisabled?: boolean;
}

/** Streams, watchers and marks. They stay outside of the signals, so a server never writes them into a page. */
export interface MicRun {
  /** Whether the list is in the page, and so needs devices and a level. */
  isOpen: boolean;
  /** Changes with every opening of a stream: an answer that comes too late is thrown away. */
  turn: number;
  /** The stream that we opened to show a level. */
  preview: Microphone | undefined;
  /** Level of the preview or of the app's stream. */
  input: VoiceInput | undefined;
  /** The stream of the app that `input` reads. */
  followed: MediaStream | undefined;
  /** Stops watching for devices that come and go. */
  unwatch: (() => void) | undefined;
  /** The status that the app heard last. */
  reported: MicrophoneStatus;
}

/** State of one selector, for the functions of this module. */
export interface MicSelectorState {
  /** What the app told the selector, read live. */
  readonly props: MicSelectorStateProps;
  /** The picked device by id, `null` for the system default. */
  readonly device: ControlledState<string | null>;
  /** Whether the microphone is muted. */
  readonly muted: ControlledState<boolean>;
  /** Whether the list is open. */
  readonly open: ControlledState<boolean>;
  /** What the browser said last. @internal */
  readonly answer: Signal<MicrophoneStatus>;
  /** Connected devices; `null` until they were listed. @internal */
  readonly found: Signal<readonly MicrophoneDevice[] | null>;
  /** The picked device as it was seen last: its name stays when it is unplugged. @internal */
  readonly seen: Signal<MicrophoneDevice | null>;
  /** Whether a preview stream is open. @internal */
  readonly previewing: Signal<boolean>;
  /** Streams and watchers that are open now. @internal */
  readonly run: MicRun;
}

/** One row of the list. */
export interface MicrophoneOption {
  /** Id of the device, `null` for the system default. */
  id: string | null;
  /** The device behind it; `undefined` while the default is not known. */
  device: MicrophoneDevice | undefined;
  /** The picked device is unplugged: it stays in the list, so the choice is not lost without a word. */
  isDisconnected: boolean;
}
