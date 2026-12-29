import { untrack } from "@rivetjs/reactivity";

import {
  canonicalKeyboardShortcut,
  keyboardEventToCanonicalShortcut,
  parseKeyboardShortcut,
} from "../keys/shortcuts.ts";
import { holdSpeech } from "./hold.ts";
import { cancelSpeech, finishSpeech, startSpeech } from "./recording.ts";
import type { SpeechRoot, SpeechState } from "./types.ts";

/** One button for the whole way: start, stop, or give up while the browser is asking. */
export function toggleSpeech(state: SpeechState, root?: SpeechRoot): void {
  const step = untrack(state.step);
  if (step === "recording") void finishSpeech(state, root);
  else if (step === "requesting") cancelSpeech(state, root);
  else void startSpeech(state, root);
}

/**
 * Press start on the trigger. In hold mode a pointer or a key holds; a press without a duration (a screen reader's click)
 * starts, and the next one stops.
 */
export function speechPressStart(state: SpeechState, pointerType: string, root?: SpeechRoot): void {
  if (state.props.mode !== "hold") return;
  if (pointerType === "virtual") toggleSpeech(state, root);
  else holdSpeech(state, root);
}

/** Press on the trigger (toggle mode; hold mode answers to `speechPressStart`). */
export function speechPress(state: SpeechState, root?: SpeechRoot): void {
  if (state.props.mode !== "hold") toggleSpeech(state, root);
}

/** `keydown` on the root: Escape throws the dictation away (and does not close the dialog around it). */
export function speechKeyDown(event: KeyboardEvent, state: SpeechState, root?: SpeechRoot): void {
  const step = untrack(state.step);
  if (event.key !== "Escape" || step === "idle" || step === "ready") return;
  event.preventDefault();
  event.stopPropagation();
  cancelSpeech(state, root);
}

/** `keydown` on the window for a shortcut like `"mod+shift+d"`: the same as pressing (or holding) the trigger. */
export function speechShortcutKeyDown(
  event: KeyboardEvent,
  shortcut: string,
  state: SpeechState,
  root?: SpeechRoot,
): void {
  if (event.defaultPrevented) return;
  const wanted = canonicalKeyboardShortcut(parseKeyboardShortcut(shortcut));
  if (keyboardEventToCanonicalShortcut(event) !== wanted) return;
  event.preventDefault();
  if (event.repeat) return;
  if (state.props.mode === "hold") holdSpeech(state, root);
  else toggleSpeech(state, root);
}
