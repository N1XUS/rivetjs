import { followStream, microphoneConstraints, openMicrophone, recordVoice } from "../voice/index.ts";
import type { VoiceSource } from "../voice/index.ts";
import { silentVoice } from "./state.ts";
import type { SpeechRun, SpeechState, SpeechStateProps } from "./types.ts";

/** A stream to record, and how to stop it. */
export interface OpenStream {
  /** The sound of the visitor, `null` when `getStream` gave none. */
  stream: MediaStream | null;
  /** Stops the stream; missing for a stream of the app. */
  close?: () => void;
}

/** Opens a stream to record: that of `getStream`, or the microphone of the browser. */
export async function openStream(props: SpeechStateProps): Promise<OpenStream> {
  if (props.getStream) {
    const stream = await props.getStream(microphoneConstraints(props.deviceId));
    if (!stream) return { stream };
    /** Turns off the microphone that was opened here. */
    const close = (): void => stream.getTracks().forEach((track) => track.stop());
    return { stream, close };
  }
  const { stream, stop } = await openMicrophone({ deviceId: props.deviceId });
  return { stream, close: stop };
}

/** Records a stream and reads its level. `onEnded` hears when the device is unplugged. */
export function recordStream({ props, run }: SpeechState, stream: MediaStream, onEnded: () => void): void {
  run.recorder = recordVoice(stream);
  if (!props.voice) run.input = followStream(stream);
  const tracks = stream.getAudioTracks();
  for (const track of tracks) track.addEventListener("ended", onEnded);
  // A stream of the app lives on: it must not hold on to every dictation it was used for.
  run.unwatch = () => tracks.forEach((track) => track.removeEventListener("ended", onEnded));
}

/** The level of the running recording: that of the app, that of the stream, or silence. */
export const voiceOf = ({ props, run }: SpeechState): VoiceSource =>
  props.voice ?? run.input?.read ?? silentVoice;

/** Ends the recording side: level, timer, holds and the stream if it was opened here. */
export function closeInput(run: SpeechRun): void {
  clearInterval(run.timer);
  run.input?.stop();
  run.unwatch?.();
  run.close?.();
  run.letGo?.();
  run.timer = run.input = run.close = run.read = run.recorder = run.unwatch = run.letGo = undefined;
}
