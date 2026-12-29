import { signal, untrack } from "@rivetjs/reactivity";

import { controllable } from "../interactions/controllable.ts";
import { liveAt } from "../utils/live.tsx";
import type { MicrophoneDevice, MicrophoneStatus } from "../voice/index.ts";
import { micDeviceOf, micStatus } from "./selection.ts";
import type { MicSelectorState, MicSelectorStateProps } from "./types.ts";

/** Selector state. `props` is read live: pass an object with getters to change options later. */
export function createMicSelectorState(props: MicSelectorStateProps = {}): MicSelectorState {
  const first = untrack(() => ({
    deviceId: props.defaultDeviceId ?? null,
    isMuted: props.defaultMuted ?? false,
    isOpen: props.defaultOpen ?? false,
  }));
  const state: MicSelectorState = {
    props,
    device: controllable<string | null>(
      liveAt(props, "deviceId") as MicSelectorStateProps["deviceId"],
      first.deviceId,
      (id) => props.onDeviceChange?.(id, micDeviceOf(state, id)),
    ),
    muted: controllable<boolean>(
      liveAt(props, "isMuted") as MicSelectorStateProps["isMuted"],
      first.isMuted,
      (isMuted) => props.onMuteChange?.(isMuted),
    ),
    open: controllable<boolean>(
      liveAt(props, "isOpen") as MicSelectorStateProps["isOpen"],
      first.isOpen,
      (isOpen) => props.onOpenChange?.(isOpen),
    ),
    answer: signal<MicrophoneStatus>("prompt"),
    found: signal<readonly MicrophoneDevice[] | null>(null),
    seen: signal<MicrophoneDevice | null>(null),
    previewing: signal(false),
    run: {
      isOpen: false,
      turn: 0,
      preview: undefined,
      input: undefined,
      followed: undefined,
      unwatch: undefined,
      reported: "prompt",
    },
  };
  state.run.reported = untrack(() => micStatus(state));
  return state;
}
